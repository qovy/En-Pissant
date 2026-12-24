import { Chess } from 'chess.js'
import { fileOf, other, rankOf, toSquare, type BoardMap, type Color, type MoveInput, type Square } from './types'

const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]

/**
 * Squares a piece could reach if the board changes in its favour. Blockers are ignored on purpose:
 * the opponent's reply may clear the way or land on a square you want to recapture on.
 */
export function premoveDests(board: BoardMap, from: Square, castling: { k: boolean; q: boolean }): Square[] {
  const piece = board[from]
  if (!piece) return []
  const f = fileOf(from)
  const r = rankOf(from)
  const out: Square[] = []
  const add = (df: number, dr: number) => {
    const sq = toSquare(f + df, r + dr)
    if (sq) out.push(sq)
    return sq !== null
  }
  const slide = (dirs: number[][]) => {
    for (const [df, dr] of dirs) for (let i = 1; add(df * i, dr * i); i++);
  }
  switch (piece.type) {
    case 'p': {
      const up = piece.color === 'w' ? 1 : -1
      add(0, up)
      if (r === (piece.color === 'w' ? 1 : 6)) add(0, 2 * up)
      add(1, up)
      add(-1, up)
      break
    }
    case 'n':
      KNIGHT.forEach(([df, dr]) => add(df, dr))
      break
    case 'b':
      slide(DIAG)
      break
    case 'r':
      slide(STRAIGHT)
      break
    case 'q':
      slide([...DIAG, ...STRAIGHT])
      break
    case 'k':
      ;[...DIAG, ...STRAIGHT].forEach(([df, dr]) => add(df, dr))
      if (from === `e${piece.color === 'w' ? 1 : 8}`) {
        if (castling.k) add(2, 0)
        if (castling.q) add(-2, 0)
      }
  }
  return out
}

/** The board as it would look once the queued premoves have been played. */
export function applyPremoves(board: BoardMap, premoves: MoveInput[]): BoardMap {
  const next = { ...board }
  for (const { from, to, promotion } of premoves) {
    const piece = next[from]
    if (!piece) continue
    delete next[from]
    next[to] = promotion ? { ...piece, type: promotion } : piece
    if (piece.type === 'k' && Math.abs(fileOf(from) - fileOf(to)) === 2) {
      const rank = from[1]
      const [rf, rt] = to[0] === 'g' ? ['h', 'f'] : ['a', 'd']
      const rook = next[`${rf}${rank}` as Square]
      if (rook) {
        delete next[`${rf}${rank}` as Square]
        next[`${rt}${rank}` as Square] = rook
      }
    }
  }
  return next
}

/** Castling rights left for `color` after its queued premoves. */
export function castlingAfter(fen: string, color: Color, premoves: MoveInput[]) {
  const rights = new Chess(fen).getCastlingRights(color)
  const rank = color === 'w' ? '1' : '8'
  const left = (sq: string) => premoves.some((m) => m.from === sq)
  const kingMoved = left(`e${rank}`)
  return { k: rights.k && !kingMoved && !left(`h${rank}`), q: rights.q && !kingMoved && !left(`a${rank}`) }
}

export const waitingSide = (fen: string): Color => other(fen.split(' ')[1] as Color)
