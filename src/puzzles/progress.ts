import { useSyncExternalStore } from 'react'
import { NEW_RATING, rate, type Rating } from '../core/glicko'
import { load, save } from '../storage/local'
import type { Puzzle } from './attempt'

/** Days until a missed puzzle comes back, longer after every success. After the last one it is learnt. */
export const STEPS = [1, 3, 7, 16, 35]
const DAY = 86_400_000
/** How sure the puzzles' own ratings are, on average. */
const PUZZLE_RD = 80
const KEEP = { seen: 4000, again: 400, history: 100, daily: 1000 }

export interface Again {
  puzzle: Puzzle
  /** Place in STEPS. */
  step: number
  due: number
}
export const RACES = ['rush-3', 'rush-5', 'survival'] as const
export type RaceKind = (typeof RACES)[number]

export interface Progress {
  rating: Rating
  /** Highest rating once it had settled. */
  top: number
  solved: number
  missed: number
  streak: number
  bestStreak: number
  /** Ratings after each rated puzzle, oldest first. */
  history: number[]
  /** Newest last. */
  seen: string[]
  again: Again[]
  learnt: number
  daily: Record<string, 'solved' | 'missed'>
  best: Record<RaceKind, number>
  battles: { won: number; drawn: number; lost: number }
  themes: Record<string, [solved: number, tried: number]>
}

export const EMPTY: Progress = {
  rating: NEW_RATING, top: 0, solved: 0, missed: 0, streak: 0, bestStreak: 0, history: [], seen: [], again: [], learnt: 0, daily: {},
  best: { 'rush-3': 0, 'rush-5': 0, survival: 0 }, battles: { won: 0, drawn: 0, lost: 0 }, themes: {},
}

/** The start of the day, in the player's own time zone. */
const midnight = (now: number) => new Date(now).setHours(0, 0, 0, 0)
export const dayKey = (now: number) => {
  const d = new Date(now)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** Midday avoids trouble on the days the clocks change. */
const inDays = (now: number, days: number) => midnight(midnight(now) + DAY / 2 + days * DAY)

/** Books a first try at a puzzle. `rated` puzzles also move the rating. */
export function record(p: Progress, puzzle: Puzzle, ok: boolean, rated: boolean): Progress {
  const next: Progress = { ...p, seen: [...p.seen.filter((id) => id !== puzzle.id), puzzle.id].slice(-KEEP.seen) }
  if (ok) next.solved++
  else next.missed++
  next.streak = ok ? p.streak + 1 : 0
  next.bestStreak = Math.max(p.bestStreak, next.streak)
  next.themes = { ...p.themes }
  for (const t of puzzle.themes) {
    const [solved, tried] = p.themes[t] ?? [0, 0]
    next.themes[t] = [solved + Number(ok), tried + 1]
  }
  if (rated) {
    const r = rate(p.rating, [{ rating: puzzle.rating, rd: PUZZLE_RD, score: Number(ok) }])
    // A floor on the doubt keeps the rating able to follow someone who improves.
    next.rating = { ...r, rating: Math.min(3200, Math.max(200, r.rating)), rd: Math.max(65, r.rd) }
    next.history = [...p.history, Math.round(next.rating.rating)].slice(-KEEP.history)
    if (next.rating.rd < 110) next.top = Math.max(p.top, Math.round(next.rating.rating))
  }
  return next
}

/** Puts a missed puzzle on the list to come back tomorrow. */
export function remember(p: Progress, puzzle: Puzzle, now: number): Progress {
  const again = [{ puzzle, step: 0, due: inDays(now, STEPS[0]) }, ...p.again.filter((a) => a.puzzle.id !== puzzle.id)]
  return { ...p, again: again.slice(0, KEEP.again) }
}

/** Books a second look. Practising early never moves a puzzle forward, but missing it does start it over. */
export function reviewed(p: Progress, id: string, ok: boolean, now: number): Progress {
  const a = p.again.find((x) => x.puzzle.id === id)
  if (!a) return p
  if (!ok) return remember(p, a.puzzle, now)
  if (a.due > now) return p
  const step = a.step + 1
  if (step >= STEPS.length) return { ...p, learnt: p.learnt + 1, again: p.again.filter((x) => x !== a) }
  return { ...p, again: p.again.map((x) => (x === a ? { ...a, step, due: inDays(now, STEPS[step]) } : x)) }
}

export const dueNow = (p: Progress, now: number) => p.again.filter((a) => a.due <= now).sort((a, b) => a.due - b.due)

export function recordDaily(p: Progress, day: string, ok: boolean): Progress {
  // The first try counts.
  if (p.daily[day]) return p
  const daily = { ...p.daily, [day]: ok ? ('solved' as const) : ('missed' as const) }
  for (const old of Object.keys(daily).sort().slice(0, -KEEP.daily)) delete daily[old]
  return { ...p, daily }
}

/** Days in a row with the daily puzzle done. Today not being done yet does not break it. */
export function dailyStreak(p: Progress, now: number): number {
  let n = 0
  for (let d = p.daily[dayKey(now)] ? 0 : 1; p.daily[dayKey(inDays(now, -d))]; d++) n++
  return n
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isPuzzle = (v: unknown): v is Puzzle => {
  const p = v as Puzzle | null
  return !!p && typeof p.id === 'string' && typeof p.fen === 'string' && Array.isArray(p.moves) && isNum(p.rating) && Array.isArray(p.themes)
}

/** Saved data can be old or damaged. Keep what makes sense and start the rest afresh. */
export function readProgress(raw: unknown): Progress {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<Progress>
  const out: Progress = { ...EMPTY }
  for (const k of ['top', 'solved', 'missed', 'streak', 'bestStreak', 'learnt'] as const) if (isNum(s[k])) out[k] = s[k]
  if (s.rating && isNum(s.rating.rating) && isNum(s.rating.rd) && isNum(s.rating.vol)) out.rating = s.rating
  if (Array.isArray(s.history)) out.history = s.history.filter(isNum)
  if (Array.isArray(s.seen)) out.seen = s.seen.filter((x) => typeof x === 'string')
  if (Array.isArray(s.again)) out.again = s.again.filter((a) => isPuzzle(a?.puzzle) && isNum(a.due) && isNum(a.step))
  if (s.daily && typeof s.daily === 'object') out.daily = s.daily
  if (s.best) out.best = { ...EMPTY.best, ...Object.fromEntries(RACES.filter((k) => isNum(s.best![k])).map((k) => [k, s.best![k]])) }
  if (s.battles && [s.battles.won, s.battles.drawn, s.battles.lost].every(isNum)) out.battles = s.battles
  if (s.themes && typeof s.themes === 'object') out.themes = Object.fromEntries(Object.entries(s.themes).filter(([, v]) => Array.isArray(v) && v.every(isNum)))
  return out
}

let current = readProgress(load('puzzles'))
const listeners = new Set<() => void>()
export const getProgress = () => current
export function update(change: (p: Progress) => Progress) {
  current = change(current)
  save('puzzles', current)
  listeners.forEach((fn) => fn())
}
export const useProgress = () =>
  useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, getProgress)
