import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ROSTER } from '../src/bots/roster'
import { Game } from '../src/core/game'
import { DEFAULT_POSITION } from '../src/core/rules'
import type { Color, MoveInput } from '../src/core/types'
import { activeStreak, beaten, bookGame, chooseLevel, did, EMPTY, fromGames, goalsMet, goalsOf, nextBot, readCareer, settled, starsOf, week, weekSummary, type Career } from '../src/career/career'
import { earnedNow, LESSON_COUNT, MEDALS } from '../src/career/medals'
import { LESSONS } from '../src/learn/lessons'
import { EMPTY as NO_LESSONS } from '../src/learn/progress'
import { dayKey, EMPTY as NO_PUZZLES, inDays } from '../src/puzzles/progress'
import { KEYS } from '../src/storage/backup'

vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} })
const NOW = new Date(2026, 4, 20, 15).getTime()
const BOT = ROSTER[4]
let id = 0
beforeEach(() => void (id = 0))

function game(you: Color, moves: string, o: { bot?: typeof BOT; helped?: boolean; coach?: boolean; fen?: string; resign?: Color; base?: number } = {}) {
  const bot = { kind: 'computer' as const, name: 'Bot', bot: o.bot ?? BOT }
  const me = { kind: 'human' as const, name: 'You' }
  const g = new Game({
    id: `g${++id}`, players: you === 'w' ? { w: me, b: bot } : { w: bot, b: me }, startFen: o.fen ?? DEFAULT_POSITION, startedAt: 0,
    timeControl: o.base ? { baseSec: o.base, incSec: 0 } : null, ...(o.coach && { coach: { id: 'trickle', help: 'some' as const } }),
  })
  for (const m of moves.split(' ')) expect(g.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] } as MoveInput), m).toBeTruthy()
  if (o.helped) g.setHelped()
  if (o.resign) g.resign(o.resign)
  expect(g.state.result).not.toBeNull()
  return g.state
}
const SCHOLAR = 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7'
const FOOL = 'f2f3 e7e5 g2g4 d8h4'

describe('your rating', () => {
  it('rises with a win and falls with a loss, more so against the unexpected', () => {
    const won = bookGame(EMPTY, game('w', SCHOLAR), 'w', NOW)
    expect(won.rating.rating).toBeGreaterThan(EMPTY.rating.rating)
    expect(won.last).toMatchObject({ outcome: 'won', why: null, rating: { from: 800, to: Math.round(won.rating.rating) } })
    const lost = bookGame(EMPTY, game('b', SCHOLAR), 'b', NOW)
    expect(lost.rating.rating).toBeLessThan(EMPTY.rating.rating)
    const strong = bookGame(EMPTY, game('w', SCHOLAR, { bot: ROSTER.at(-1) }), 'w', NOW)
    expect(strong.rating.rating).toBeGreaterThan(won.rating.rating)
  })
  it('settles near the strength somebody really has', () => {
    let c = EMPTY
    let seed = 5
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const TRUE = 1500
    for (let i = 0; i < 80; i++) {
      const bot = nextBot(c)
      const wins = rng() < 1 / (1 + 10 ** ((bot.elo - TRUE) / 400))
      c = bookGame(c, game('w', 'e2e4', { bot, resign: wins ? 'b' : 'w' }), 'w', NOW)
    }
    expect(settled(c.rating)).toBe(true)
    expect(Math.abs(c.rating.rating - TRUE)).toBeLessThan(200)
    expect(c.top).toBeGreaterThanOrEqual(Math.round(c.rating.rating))
  })
  it('leaves out help, coaches and other positions, but still counts the game', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBN1 w Qkq - 0 1'
    for (const o of [{ helped: true }, { coach: true }, { fen, resign: 'b' as const }]) {
      const c = bookGame(EMPTY, game('w', o.fen ? 'e2e4' : SCHOLAR, o), 'w', NOW)
      expect(c.rating).toEqual(EMPTY.rating)
      expect(c.last!.why).toMatch(/not rated/i)
      expect(c.total.won).toBe(1)
      expect(c.feats).toEqual({})
    }
  })
  it('books a game only once, and never one without moves', () => {
    const s = game('w', SCHOLAR)
    const once = bookGame(EMPTY, s, 'w', NOW)
    expect(bookGame(once, s, 'w', NOW)).toBe(once)
    expect(bookGame(EMPTY, { ...s, plies: [] }, 'w', NOW)).toBe(EMPTY)
  })
  it('starts where you say you are, until games know better', () => {
    expect(chooseLevel(EMPTY, 'club').rating.rating).toBe(1400)
    const c = bookGame(EMPTY, game('w', SCHOLAR), 'w', NOW)
    expect(chooseLevel(c, 'club').rating).toBe(c.rating)
  })
})

describe('stars', () => {
  it('are one for a win, one for a clean win, and one for both colours', () => {
    let c = bookGame(EMPTY, game('w', SCHOLAR, { helped: true }), 'w', NOW)
    expect(starsOf(c.versus[BOT.id])).toBe(1)
    c = bookGame(c, game('w', SCHOLAR), 'w', NOW)
    expect(c.last!.stars).toEqual([1, 2])
    c = bookGame(c, game('b', FOOL), 'b', NOW)
    expect(starsOf(c.versus[BOT.id])).toBe(3)
    c = bookGame(c, game('b', SCHOLAR), 'b', NOW)
    expect(starsOf(c.versus[BOT.id])).toBe(3)
    expect(beaten(c)).toBe(1)
  })
  it('are not given by coaches or from chosen positions', () => {
    expect(bookGame(EMPTY, game('w', SCHOLAR, { coach: true }), 'w', NOW).versus).toEqual({})
  })
  it('come along from games played before', () => {
    const g = { id: 'a', pgn: '', white: 'You', black: BOT.name, result: '1-0', you: 'w' as const, moves: 9, endedAt: 1 }
    const c = fromGames([g, { ...g, id: 'b', black: 'Somebody' }, { ...g, id: 'c', you: null }])
    expect([beaten(c), starsOf(c.versus[BOT.id]), c.total.won]).toEqual([1, 1, 1])
  })
})

describe('the next bot', () => {
  it('is about as strong as you, and not beaten yet', () => {
    expect(nextBot(chooseLevel(EMPTY, 'new')).elo).toBeLessThanOrEqual(400)
    const club = chooseLevel(EMPTY, 'club')
    const first = nextBot(club)
    expect(Math.abs(first.elo - 1400)).toBeLessThanOrEqual(150)
    const then = nextBot({ ...club, versus: { [first.id]: { won: 1, drawn: 0, lost: 0, w: true, b: false } } })
    expect(then.elo).toBeGreaterThan(first.elo)
  })
  it('always exists, also when all are beaten', () => {
    const versus = Object.fromEntries(ROSTER.map((b) => [b.id, { won: 1, drawn: 0, lost: 0, w: true, b: true }]))
    expect(nextBot({ ...EMPTY, versus })).toBeTruthy()
    expect(nextBot({ ...EMPTY, versus }, ROSTER[6].id).id).not.toBe(ROSTER[6].id)
  })
})

describe('daily goals', () => {
  it('are the same all day, with something to play, to solve and to learn', () => {
    for (let i = 0; i < 40; i++) {
      const key = dayKey(inDays(NOW, i))
      const g = goalsOf(key)
      expect(g).toEqual(goalsOf(key))
      expect([['games', 'wins'].includes(g[0].deed), g[1].deed, g[2].deed]).toEqual([true, 'puzzles', 'learn'])
    }
  })
  it('make a streak, which today cannot break before it is over', () => {
    let c: Career = EMPTY
    for (const back of [3, 2, 1]) c = did(c, 'learn', inDays(NOW, -back) + 1000)
    expect(activeStreak(c, NOW)).toBe(3)
    expect(activeStreak(did(c, 'learn', NOW), NOW)).toBe(4)
    expect(activeStreak(c, inDays(NOW, 1) + 1000)).toBe(0)
    expect(week(c, NOW).map((d) => d.met)).toEqual([0, 0, 0, 1, 1, 1, 0])
    expect(goalsMet(c, dayKey(NOW))).toBe(0)
  })
})

describe('the week at a glance', () => {
  it('adds up the last seven days only, and counts the days something was done', () => {
    let c: Career = EMPTY
    // Two games and a lesson today, three puzzles two days ago, and plenty before the week began.
    c = did(did(c, 'games', NOW), 'wins', NOW)
    c = did(did(did(c, 'puzzles', inDays(NOW, -2)), 'puzzles', inDays(NOW, -2)), 'puzzles', inDays(NOW, -2))
    c = did(c, 'learn', inDays(NOW, -6) + 1000)
    c = did(did(c, 'games', inDays(NOW, -30)), 'puzzles', inDays(NOW, 1))
    c = did(did(did(c, 'puzzles', inDays(NOW, -4)), 'puzzles', inDays(NOW, -4)), 'learn', inDays(NOW, -4))
    const s = weekSummary(c, NOW)
    expect(s.days).toHaveLength(7)
    expect(s.days.map((d) => d.key)).toEqual(week(c, NOW).map((d) => d.key))
    expect([s.games, s.wins, s.puzzles, s.learn]).toEqual([1, 1, 5, 2])
    // Today, two days ago, four days ago and six days ago.
    expect(s.activeDays).toBe(4)
    expect(s.days.at(-1)).toMatchObject({ games: 1, wins: 1, puzzles: 0, learn: 0 })
    expect(s.days[0]).toMatchObject({ learn: 1 })
    expect(s.days[2]).toMatchObject({ puzzles: 2, learn: 1 })
    expect(s.days[4]).toMatchObject({ puzzles: 3 })
  })
  it('is empty before anything has been done', () => {
    const s = weekSummary(EMPTY, NOW)
    expect([s.games, s.wins, s.puzzles, s.learn, s.activeDays]).toEqual([0, 0, 0, 0, 0])
    expect(s.days.every((d) => !d.met && d.games + d.puzzles + d.learn === 0)).toBe(true)
  })
})

describe('medals', () => {
  const facts = (career: Career) => ({ career, puzzles: NO_PUZZLES, learnt: NO_LESSONS, digests: {}, now: NOW })
  it('have names of their own, and none is there from the start', () => {
    expect(new Set(MEDALS.map((m) => m.id)).size).toBe(MEDALS.length)
    expect(new Set(MEDALS.map((m) => m.title)).size).toBe(MEDALS.length)
    expect(earnedNow(facts(EMPTY))).toEqual([])
    expect(LESSON_COUNT).toBe(LESSONS.length)
  })
  it('see what was special about a win', () => {
    const ids = (c: Career) => earnedNow(facts(c)).map((m) => m.id)
    expect(ids(bookGame(EMPTY, game('b', FOOL, { bot: ROSTER.at(-1), base: 180 }), 'b', NOW))).toEqual(expect.arrayContaining(['beat-1', 'black', 'fast', 'giant', 'blitz']))
    expect(ids(bookGame(EMPTY, game('w', SCHOLAR), 'w', NOW))).not.toContain('black')
    const passant = bookGame(EMPTY, game('w', 'e2e4 a7a6 e4e5 d7d5 e5d6', { resign: 'b' }), 'w', NOW)
    expect(ids(passant)).toContain('en-passant')
    // An ordinary pawn capture is not one, and neither is losing afterwards.
    expect(ids(bookGame(EMPTY, game('w', 'e2e4 d7d5 e4d5', { resign: 'b' }), 'w', NOW))).not.toContain('en-passant')
    expect(ids(bookGame(EMPTY, game('w', 'e2e4 a7a6 e4e5 d7d5 e5d6', { resign: 'w' }), 'w', NOW))).toEqual([])
  })
})

describe('what is saved', () => {
  it('is part of a backup and survives damage', () => {
    expect(KEYS).toContain('career')
    const c = bookGame({ ...EMPTY, name: 'Ada' }, game('w', SCHOLAR), 'w', NOW)
    expect(readCareer(JSON.parse(JSON.stringify(c)))).toEqual(c)
    for (const raw of [null, 5, [], { rating: 'x', versus: [1], days: { a: 1 }, medals: { a: 'b' }, last: { id: 4 }, history: ['a'], face: 3, total: {}, level: 'king' }]) expect(readCareer(raw)).toEqual(EMPTY)
  })
})
