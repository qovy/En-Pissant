import type { BoardMap, Color, PieceSymbol } from './types'

export const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

/** Positive when White has more material on the board. */
export function materialBalance(board: BoardMap): number {
  let sum = 0
  for (const p of Object.values(board)) if (p) sum += p.color === 'w' ? VALUE[p.type] : -VALUE[p.type]
  return sum
}

/** Pieces taken by `by`, cheapest first. */
export function capturedBy(plies: { color: Color; captured?: PieceSymbol }[], by: Color): PieceSymbol[] {
  return plies
    .filter((p) => p.color === by && p.captured)
    .map((p) => p.captured!)
    .sort((a, b) => VALUE[a] - VALUE[b] || a.localeCompare(b))
}
