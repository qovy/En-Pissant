import { inDays, STEPS } from '../puzzles/progress'
import type { Color } from '../core/types'
import { makeStore } from '../storage/store'

/** "perfect" means without a mistake or any help. */
export type Mark = 'done' | 'perfect'

/** A line of your own, saved from the explorer. */
export interface OwnLine {
  id: string
  title: string
  side: Color
  moves: string[]
}

export interface Learnt {
  lessons: Record<string, Mark>
  endgames: Record<string, Mark>
  /** Best scores of the coordinate trainer, by exercise and side. */
  coords: Record<string, number>
  /** Opening lines you know: how often in a row they went well, and when they come back. */
  lines: Record<string, { step: number; due: number }>
  own: OwnLine[]
}

export const EMPTY: Learnt = { lessons: {}, endgames: {}, coords: {}, lines: {}, own: [] }

/** A perfect run is never taken away again. */
export const mark = (all: Record<string, Mark>, id: string, how: Mark) => (all[id] === 'perfect' ? all : { ...all, [id]: how })

/** Books a line played from memory. Practising early never moves it forward, but forgetting it does start it over. */
export function bookLine(p: Learnt, id: string, ok: boolean, now: number): Learnt {
  const card = p.lines[id]
  if (ok && card && card.due > now) return p
  const step = ok && card ? Math.min(card.step + 1, STEPS.length - 1) : 0
  return { ...p, lines: { ...p.lines, [id]: { step, due: inDays(now, STEPS[step]) } } }
}

export const dueLines = (p: Learnt, now: number) =>
  Object.entries(p.lines).filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([id]) => id)

export function removeOwn(p: Learnt, id: string): Learnt {
  const lines = { ...p.lines }
  delete lines[id]
  return { ...p, lines, own: p.own.filter((o) => o.id !== id) }
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const only = <T,>(raw: unknown, ok: (v: unknown) => v is T): Record<string, T> =>
  raw && typeof raw === 'object' ? (Object.fromEntries(Object.entries(raw).filter(([, v]) => ok(v))) as Record<string, T>) : {}
const isMark = (v: unknown): v is Mark => v === 'done' || v === 'perfect'

/** Saved data can be old or damaged. Keep what makes sense. */
export function readLearnt(raw: unknown): Learnt {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<Learnt>
  return {
    lessons: only(s.lessons, isMark),
    endgames: only(s.endgames, isMark),
    coords: only(s.coords, isNum),
    lines: only(s.lines, (v): v is { step: number; due: number } => !!v && isNum((v as { step: number }).step) && isNum((v as { due: number }).due)),
    own: Array.isArray(s.own)
      ? s.own.filter((o) => typeof o?.id === 'string' && typeof o.title === 'string' && (o.side === 'w' || o.side === 'b') && Array.isArray(o.moves) && o.moves.every((m) => typeof m === 'string'))
      : [],
  }
}

const store = makeStore('learn', readLearnt)
export const { get: getLearnt, update: updateLearnt, use: useLearnt } = store
