import { FILES, type Color, type Square } from '../core/types'

export type Exercise = 'find' | 'name'
export type View = Color | 'both'
export const SECONDS = 30

const ALL = Array.from({ length: 64 }, (_, i) => `${FILES[i % 8]}${Math.floor(i / 8) + 1}` as Square)

/** Any square but the last few, so nothing comes twice in a row. */
export function nextSquare(recent: Square[], random: () => number): Square {
  const open = ALL.filter((s) => !recent.slice(-4).includes(s))
  return open[Math.floor(random() * open.length)]
}

export const recordKey = (exercise: Exercise, view: View) => `${exercise}-${view}`
