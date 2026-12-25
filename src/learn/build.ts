import type { Arrow } from '../board/Arrows'
import type { Square } from '../core/types'
import type { Ask, Collect, Find, Show, Tap } from './types'

/** Short ways to write lesson steps. Squares and moves are written as "e4 d5" and "Nf7+ Kg8 Nxd8". Other good moves as "Kd4 Kd5 | Ra1": first turn | second turn. */
type Extra = { side?: 'w' | 'b'; arrows?: string; spots?: string; proof?: string }

const split = (s: string) => s.split(' ').filter(Boolean)
/** "e2e4" is teal, "e2e4!" red and "e2e4?" blue. */
const arrow = (s: string): Arrow => ({
  from: s.slice(0, 2) as Square,
  to: s.slice(2, 4) as Square,
  colour: s[4] === '!' ? 'alt' : s[4] === '?' ? 'third' : 'main',
})
const decor = ({ side, arrows, spots, proof }: Extra) => ({
  ...(side && { side }),
  ...(proof && { proof }),
  ...(arrows && { arrows: split(arrows).map(arrow) }),
  ...(spots && { spots: Object.fromEntries(split(spots).map((s) => [s.slice(0, 2), s[2] === '!' ? ('alt' as const) : s[2] === '?' ? ('third' as const) : ('main' as const)])) }),
})
/** Positions may be written without the parts that hardly ever matter. */
const full = (fen: string) => {
  const p = fen.split(' ')
  return [p[0], p[1] ?? 'w', p[2] ?? '-', p[3] ?? '-', p[4] ?? '0', p[5] ?? '1'].join(' ')
}

export const show = (fen: string, text: string, extra: Extra = {}): Show => ({ kind: 'show', fen: full(fen), text, ...decor(extra) })

export const collect = (fen: string, drops: string, best: number, text: string, done: string, extra: Extra = {}): Collect => ({
  kind: 'collect', fen: full(fen), drops: split(drops) as Square[], best, text, done, ...decor(extra),
})

export const tap = (fen: string, squares: string, text: string, done: string, extra: Extra = {}): Tap => ({
  kind: 'tap', fen: full(fen), squares: split(squares) as Square[], text, done, ...decor(extra),
})

export const find = (
  fen: string, line: string, text: string, done: string,
  { also, told, hint, wrong, lead, ...extra }: Extra & { also?: string; told?: boolean; hint?: string; wrong?: Record<string, string>; lead?: boolean } = {},
): Find => ({
  kind: 'find', fen: full(fen), line: split(line), text, done, ...(also && { also: also.split('|').map(split) }), ...(told && { told }), ...(hint && { hint }), ...(wrong && { wrong }), ...(lead && { lead }), ...decor(extra),
})

export const ask = (fen: string, text: string, options: string[], answer: number, done: string, extra: Extra = {}): Ask => ({
  kind: 'ask', fen: full(fen), text, options, answer, done, ...decor(extra),
})

/** A moment from a real game, from the open Lichess puzzle database. The line starts with the other side's move. */
export const real = (fen: string, line: string, text: string, done: string, hint?: string): Find =>
  find(fen, line, text, done, { lead: true, ...(hint && { hint }) })
