import type { BoardMap, BoardPiece, Square } from '../core/types'
import { fileOf, rankOf } from '../core/types'

export interface TrackedPiece extends BoardPiece {
  id: number
  square: Square
}

let nextId = 1

const distance = (a: Square, b: Square) =>
  Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)))

/**
 * Matches the pieces of a new position to the ones already on screen, so each keeps its identity
 * and slides to its new square. Works for any jump: moves, takebacks, browsing the move list.
 */
export function trackPieces(prev: TrackedPiece[], board: BoardMap): TrackedPiece[] {
  const free = new Map(prev.map((p) => [p.square, p]))
  const out: TrackedPiece[] = []
  const missing: [Square, BoardPiece][] = []
  for (const [sq, piece] of Object.entries(board) as [Square, BoardPiece][]) {
    const same = free.get(sq)
    if (same && same.color === piece.color && same.type === piece.type) {
      out.push(same)
      free.delete(sq)
    } else missing.push([sq, piece])
  }
  const take = (sq: Square, fits: (p: TrackedPiece) => boolean) => {
    let best: TrackedPiece | undefined
    for (const p of free.values())
      if (fits(p) && (!best || distance(p.square, sq) < distance(best.square, sq))) best = p
    if (best) free.delete(best.square)
    return best
  }
  const unmatched = missing.filter(([sq, piece]) => {
    const from = take(sq, (p) => p.color === piece.color && p.type === piece.type)
    if (from) out.push({ ...piece, id: from.id, square: sq })
    return !from
  })
  for (const [sq, piece] of unmatched) {
    // A promotion, or one being undone: the pawn and the new piece are the same object.
    const from = take(sq, (p) => p.color === piece.color && (p.type === 'p' || piece.type === 'p') && distance(p.square, sq) === 1)
    out.push({ ...piece, id: from?.id ?? nextId++, square: sq })
  }
  // A steady order keeps the browser from re-creating elements in the middle of an animation.
  return out.sort((a, b) => a.id - b.id)
}
