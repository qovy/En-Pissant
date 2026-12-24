import type { Color, PieceSymbol, Square } from 'chess.js'

export type { Color, PieceSymbol, Square }
export type PromotionPiece = 'q' | 'r' | 'b' | 'n'

export interface BoardPiece {
  color: Color
  type: PieceSymbol
}
export type BoardMap = Partial<Record<Square, BoardPiece>>

export interface MoveInput {
  from: Square
  to: Square
  promotion?: PromotionPiece
}

export const other = (c: Color): Color => (c === 'w' ? 'b' : 'w')
export const colorName = (c: Color) => (c === 'w' ? 'White' : 'Black')

export const FILES = 'abcdefgh'
export const fileOf = (s: Square) => s.charCodeAt(0) - 97
export const rankOf = (s: Square) => Number(s[1]) - 1
export const toSquare = (file: number, rank: number): Square | null =>
  file >= 0 && file < 8 && rank >= 0 && rank < 8 ? (`${FILES[file]}${rank + 1}` as Square) : null
