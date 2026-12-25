import { FILES, type BoardMap, type Color, type Square } from './types'

export type Castling = Record<'K' | 'Q' | 'k' | 'q', boolean>
const HOME = { K: ['e1', 'h1', 'w'], Q: ['e1', 'a1', 'w'], k: ['e8', 'h8', 'b'], q: ['e8', 'a8', 'b'] } as const

/** Castling is only on offer while king and rook stand where they started. */
export const canCastle = (map: BoardMap, right: keyof Castling): boolean => {
  const [king, rook, color] = HOME[right]
  const is = (sq: Square, type: string) => map[sq]?.color === color && map[sq]?.type === type
  return is(king, 'k') && is(rook, 'r')
}

/** Writes down a position somebody put together by hand. */
export function buildFen(map: BoardMap, turn: Color, castling: Castling): string {
  const rows = Array.from({ length: 8 }, (_, r) =>
    [...FILES]
      .map((f) => {
        const p = map[`${f}${8 - r}` as Square]
        return p ? (p.color === 'w' ? p.type.toUpperCase() : p.type) : '1'
      })
      .join('')
      .replace(/1+/g, (gap) => String(gap.length)),
  )
  const rights = (['K', 'Q', 'k', 'q'] as const).filter((k) => castling[k] && canCastle(map, k)).join('')
  return `${rows.join('/')} ${turn} ${rights || '-'} - 0 1`
}
