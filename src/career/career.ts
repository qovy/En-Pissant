import type { AvatarSpec } from '../bots/portrait'
import { readAvatar } from '../bots/custom'
import { ROSTER } from '../bots/roster'
import type { GameState } from '../core/game'
import { rate, type Rating } from '../core/glicko'
import { DEFAULT_POSITION } from '../core/rules'
import type { Color } from '../core/types'
import { dayKey, inDays } from '../puzzles/progress'
import { outcomeOf, type Outcome, type Tally } from '../report/stats'
import { getGames, type SavedGame } from '../storage/games'
import { makeStore } from '../storage/store'

/** What you can say about yourself on the first visit, and the rating it starts you on. */
export const LEVELS = [
  { id: 'new', name: 'I have never played', rating: 300 },
  { id: 'rules', name: 'I know how the pieces move', rating: 500 },
  { id: 'casual', name: 'I play now and then', rating: 900 },
  { id: 'club', name: 'I play a lot', rating: 1400 },
  { id: 'strong', name: 'I play tournaments', rating: 1900 },
] as const
export type LevelId = (typeof LEVELS)[number]['id']

/** How you did against one bot. */
export interface Versus extends Tally {
  /** Won without taking a move back, with each colour. */
  w: boolean
  b: boolean
}

/** Things worth remembering about a game you won against a bot. */
export const FEATS = ['black', 'giant', 'fast', 'blitz', 'long', 'pawn-mate', 'knight-mate', 'underpromotion', 'en-passant', 'queenless'] as const
export type Feat = (typeof FEATS)[number]

export const DEEDS = ['games', 'wins', 'puzzles', 'learn'] as const
export type Deed = (typeof DEEDS)[number]
export type Day = Record<Deed, number>

/** What the last game against the computer changed, for the end of the game. */
export interface Booked {
  id: string
  outcome: Outcome
  /** Null when the game did not count. */
  rating: { from: number; to: number } | null
  why: string | null
  bot: string | null
  /** Before and after. */
  stars: [number, number]
}

export interface Career {
  name: string
  face: AvatarSpec | null
  level: LevelId | null
  rating: Rating
  /** Highest rating once it had settled. */
  top: number
  history: number[]
  total: Tally
  versus: Record<string, Versus>
  feats: Partial<Record<Feat, number>>
  days: Record<string, Day>
  /** When each medal was earned. */
  medals: Record<string, number>
  last: Booked | null
}

const START = 800
const KEEP = { history: 200, days: 800 }
/** The bots' ratings are steady, so there is little doubt about them. */
const BOT_RD = 60
const NOBODY: Versus = { won: 0, drawn: 0, lost: 0, w: false, b: false }
const fresh = (rating: number): Rating => ({ rating, rd: 350, vol: 0.06 })

export const EMPTY: Career = {
  name: '', face: null, level: null, rating: fresh(START), top: 0, history: [], total: { won: 0, drawn: 0, lost: 0 }, versus: {}, feats: {}, days: {}, medals: {}, last: null,
}

/** One star for beating a bot, one for doing it without taking a move back, one for doing that with both colours. */
export const starsOf = (v: Versus | undefined) => (v ? Number(v.won > 0) + Number(v.w || v.b) + Number(v.w && v.b) : 0)
export const rosterStars = (c: Career) => ROSTER.reduce((n, b) => n + starsOf(c.versus[b.id]), 0)
export const beaten = (c: Career) => ROSTER.filter((b) => c.versus[b.id]?.won).length
/** Until enough games are in, the rating is only a guess. */
export const settled = (r: Rating) => r.rd < 110
export const showRating = (r: Rating) => `${Math.round(r.rating)}${settled(r) ? '' : '?'}`

export const chooseLevel = (c: Career, id: LevelId): Career => ({
  ...c,
  level: id,
  // Once games have been played, they say more than a guess.
  rating: c.history.length ? c.rating : fresh(LEVELS.find((l) => l.id === id)!.rating),
})

/** The next bot to beat: the weakest you have not beaten that is about as strong as you. */
export function nextBot(c: Career, not?: string) {
  const open = ROSTER.filter((b) => b.id !== not && !c.versus[b.id]?.won)
  return (
    open.find((b) => b.elo >= c.rating.rating - 100) ??
    open.at(-1) ??
    [...ROSTER].filter((b) => b.id !== not).sort((a, b) => Math.abs(a.elo - c.rating.rating) - Math.abs(b.elo - c.rating.rating))[0]
  )
}

export function did(c: Career, deed: Deed, now: number): Career {
  const key = dayKey(now)
  const day = c.days[key] ?? { games: 0, wins: 0, puzzles: 0, learn: 0 }
  const days = { ...c.days, [key]: { ...day, [deed]: day[deed] + 1 } }
  for (const old of Object.keys(days).sort().slice(0, -KEEP.days)) delete days[old]
  return { ...c, days }
}

/** Why a finished game does not move your rating, or null when it does. */
export function whyNot(s: Pick<GameState, 'config'>): string | null {
  const { config } = s
  if (config.coach) return 'Games with a coach are for learning, so they are not rated.'
  if (config.helped) return 'Not rated, because you took a move back.'
  if (config.startFen !== DEFAULT_POSITION) return 'Not rated, because it started from a position of its own.'
  return null
}

function featsOf(s: GameState, you: Color, mine: number, theirs: number): Feat[] {
  const { plies, config } = s
  const last = plies.at(-1)!
  const mate = s.result?.reason === 'checkmate'
  const moves = Math.ceil(plies.length / 2)
  const own = plies.filter((p) => p.color === you)
  const has: Record<Feat, boolean> = {
    black: you === 'b',
    giant: theirs >= mine + 200,
    fast: mate && moves <= 20,
    blitz: !!config.timeControl && config.timeControl.baseSec <= 180,
    long: moves >= 60,
    'pawn-mate': mate && last.piece === 'p' && !last.promotion,
    'knight-mate': mate && last.piece === 'n',
    underpromotion: own.some((p) => p.promotion && p.promotion !== 'q'),
    // The square was empty, and a pawn was taken all the same.
    'en-passant': plies.some((p, i) => p.color === you && p.piece === 'p' && !!p.captured && plies[i - 1]?.fen.split(' ')[3] === p.to),
    queenless: plies.some((p) => p.color !== you && p.captured === 'q') && !own.some((p) => p.promotion),
  }
  return FEATS.filter((f) => has[f])
}

/** Books a finished game against the computer. */
export function bookGame(c: Career, s: GameState, you: Color, now: number): Career {
  const { result, config } = s
  const bot = config.players[you === 'w' ? 'b' : 'w'].bot
  if (!result || !s.plies.length || !bot || c.last?.id === config.id) return c
  const outcome: Outcome = !result.winner ? 'drawn' : result.winner === you ? 'won' : 'lost'
  const why = whyNot(s)
  let next: Career = { ...did(c, 'games', now), total: { ...c.total, [outcome]: c.total[outcome] + 1 } }
  if (outcome === 'won') next = did(next, 'wins', now)

  if (!why) {
    const r = rate(c.rating, [{ rating: bot.elo, rd: BOT_RD, score: outcome === 'won' ? 1 : outcome === 'drawn' ? 0.5 : 0 }])
    // A floor on the doubt keeps the rating able to follow someone who improves.
    next.rating = { ...r, rating: Math.min(3400, Math.max(100, r.rating)), rd: Math.max(60, r.rd) }
    next.history = [...(c.history.length ? c.history : [Math.round(c.rating.rating)]), Math.round(next.rating.rating)].slice(-KEEP.history)
    if (settled(next.rating)) next.top = Math.max(c.top, Math.round(next.rating.rating))
    if (outcome === 'won') {
      next.feats = { ...c.feats }
      for (const f of featsOf(s, you, c.rating.rating, bot.elo)) next.feats[f] = (next.feats[f] ?? 0) + 1
    }
  }

  // Stars are for bots met on equal terms: from the start, and without a coach.
  const met = !config.coach && config.startFen === DEFAULT_POSITION && bot.id !== 'sparring'
  const before = c.versus[bot.id] ?? NOBODY
  if (met) {
    const after = { ...before, [outcome]: before[outcome] + 1 }
    if (outcome === 'won' && !why) after[you] = true
    next.versus = { ...c.versus, [bot.id]: after }
  }
  next.last = {
    id: config.id, outcome, why, bot: met ? bot.id : null,
    rating: why ? null : { from: Math.round(c.rating.rating), to: Math.round(next.rating.rating) },
    stars: [starsOf(before), starsOf(next.versus[bot.id])],
  }
  return next
}

/** Three small goals, the same all day. Any one of them keeps the streak alive. */
export function goalsOf(key: string): { deed: Deed; need: number; text: string }[] {
  let h = 7
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const puzzles = [3, 5, 8][h % 3]
  return [
    [
      { deed: 'games' as const, need: 1, text: 'Finish a game' },
      { deed: 'wins' as const, need: 1, text: 'Beat a bot' },
      { deed: 'games' as const, need: 2, text: 'Finish two games' },
    ][(h >>> 3) % 3],
    { deed: 'puzzles', need: puzzles, text: `Solve ${puzzles} puzzles` },
    { deed: 'learn', need: 1, text: 'Learn something' },
  ]
}
export const goalsMet = (c: Career, key: string) => goalsOf(key).filter((g) => (c.days[key]?.[g.deed] ?? 0) >= g.need).length

/** Days in a row with a goal reached. Today not being done yet does not break it. */
export function activeStreak(c: Career, now: number): number {
  let n = 0
  for (let d = goalsMet(c, dayKey(now)) ? 0 : 1; goalsMet(c, dayKey(inDays(now, -d))); d++) n++
  return n
}
/** The last seven days, oldest first. */
export const week = (c: Career, now: number) =>
  Array.from({ length: 7 }, (_, i) => {
    const at = inDays(now, i - 6)
    return { key: dayKey(at), at, met: goalsMet(c, dayKey(at)) }
  })

export interface WeekDay {
  key: string
  at: number
  games: number
  wins: number
  puzzles: number
  learn: number
  /** How many of the day's goals were reached. */
  met: number
}

/** What the last seven days added up to, for the summary on the You page. */
export interface WeekSummary {
  /** Oldest first, today last. */
  days: WeekDay[]
  games: number
  wins: number
  puzzles: number
  learn: number
  /** Days with at least one game, puzzle or lesson. */
  activeDays: number
}

export function weekSummary(c: Career, now: number): WeekSummary {
  const days: WeekDay[] = week(c, now).map(({ key, at, met }) => {
    const d = c.days[key]
    return { key, at, met, games: d?.games ?? 0, wins: d?.wins ?? 0, puzzles: d?.puzzles ?? 0, learn: d?.learn ?? 0 }
  })
  const sum = (pick: (d: WeekDay) => number) => days.reduce((n, d) => n + pick(d), 0)
  return {
    days,
    games: sum((d) => d.games),
    wins: sum((d) => d.wins),
    puzzles: sum((d) => d.puzzles),
    learn: sum((d) => d.learn),
    activeDays: days.filter((d) => d.games + d.puzzles + d.learn > 0).length,
  }
}

/** People who played before there was a career keep the bots they beat. How they did it is not known, so that is one star each. */
export function fromGames(games: SavedGame[]): Career {
  const c: Career = { ...EMPTY, total: { ...EMPTY.total }, versus: {} }
  for (const g of games) {
    const o = outcomeOf(g)
    const bot = o && ROSTER.find((b) => b.name === (g.you === 'w' ? g.black : g.white))
    if (!o || !bot) continue
    c.total[o]++
    const v = c.versus[bot.id] ?? NOBODY
    c.versus[bot.id] = { ...v, [o]: v[o] + 1 }
  }
  return c
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const numbers = (v: unknown) => Object.fromEntries(Object.entries(obj(v)).filter(([, n]) => isNum(n))) as Record<string, number>
const isTally = (v: unknown): v is Tally => [obj(v).won, obj(v).drawn, obj(v).lost].every(isNum)

/** Saved data can be old or damaged. Keep what makes sense and start the rest afresh. */
export function readCareer(raw: unknown): Career {
  if (!raw || typeof raw !== 'object') return fromGames(getGames())
  const s = raw as Partial<Career>
  const r = obj(s.rating)
  const last = obj(s.last)
  return {
    name: typeof s.name === 'string' ? s.name.slice(0, 24) : '',
    face: s.face && typeof s.face === 'object' ? readAvatar(s.face, 'you') : null,
    level: LEVELS.some((l) => l.id === s.level) ? s.level! : null,
    rating: [r.rating, r.rd, r.vol].every(isNum) ? (r as unknown as Rating) : EMPTY.rating,
    top: isNum(s.top) ? s.top : 0,
    history: Array.isArray(s.history) ? s.history.filter(isNum) : [],
    total: isTally(s.total) ? s.total : EMPTY.total,
    versus: Object.fromEntries(Object.entries(obj(s.versus)).filter(([, v]) => isTally(v))) as Career['versus'],
    feats: numbers(s.feats),
    days: Object.fromEntries(Object.entries(obj(s.days)).filter(([, d]) => DEEDS.every((k) => isNum(obj(d)[k])))) as Career['days'],
    medals: numbers(s.medals),
    last: typeof last.id === 'string' && ['won', 'drawn', 'lost'].includes(last.outcome as string) && Array.isArray(last.stars) ? (s.last as Booked) : null,
  }
}

const store = makeStore('career', readCareer)
export const { get: getCareer, update: updateCareer, use: useCareer } = store
export const book = (deed: Deed) => updateCareer((c) => did(c, deed, Date.now()))
