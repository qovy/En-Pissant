import type { Move } from 'chess.js'
import { VALUE } from '../core/material'
import { fileOf, rankOf, type BoardMap, type Color, type Square } from '../core/types'
import type { Style } from './types'

export interface MoveContext {
  board: BoardMap
  /** Non-pawn material on the board, both sides. 62 at the start. */
  material: number
  myKing: Square
  theirKing: Square
  ply: number
}

const distance = (a: Square, b: Square) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)))

export function contextOf(board: BoardMap, side: Color, ply: number): MoveContext {
  let material = 0
  let myKing = 'e1' as Square
  let theirKing = 'e8' as Square
  for (const [sq, p] of Object.entries(board) as [Square, NonNullable<BoardMap[Square]>][]) {
    if (p.type === 'k') {
      if (p.color === side) myKing = sq
      else theirKing = sq
    } else if (p.type !== 'p') material += VALUE[p.type]
  }
  return { board, material, myKing, theirKing, ply }
}

export const isEndgame = (c: MoveContext) => c.material <= 26

const centrality = (sq: Square) => 3.5 - Math.max(Math.abs(fileOf(sq) - 3.5), Math.abs(rankOf(sq) - 3.5))

/**
 * How much a playing style likes a move, in centipawns. This never overrides a real difference in
 * quality. It only tips the balance between moves of similar strength.
 * `hidden` is how much better the move is than it looks at a glance.
 */
export function styleBonus(m: Move, style: Style, c: MoveContext, hidden: number): number {
  const queensOff = m.captured === 'q' && m.piece === 'q'
  const trade = !!m.captured && m.piece !== 'p' && VALUE[m.captured] >= VALUE[m.piece] && m.captured !== 'p'
  const closer = distance(m.from, c.theirKing) - distance(m.to, c.theirKing)
  const advance = m.color === 'w' ? rankOf(m.to) : 7 - rankOf(m.to)
  switch (style) {
    case 'balanced':
      return 0
    case 'aggressive':
      return (
        (/[+#]/.test(m.san) ? 25 : 0) +
        (m.captured && !queensOff ? 10 : 0) +
        (m.piece !== 'k' ? closer * 6 : 0) +
        (m.piece === 'p' && advance >= 3 && Math.abs(fileOf(m.to) - fileOf(c.theirKing)) <= 2 ? 12 : 0) -
        (queensOff ? 35 : 0)
      )
    case 'defensive': {
      const shield = m.piece === 'p' && c.ply > 8 && distance(m.from, c.myKing) <= 1
      return (
        (m.isKingsideCastle() || m.isQueensideCastle() ? 45 : 0) +
        (m.piece !== 'k' && m.piece !== 'p' && distance(m.to, c.myKing) <= 2 ? 12 : 0) +
        (trade ? 8 : 0) -
        (shield ? 20 : 0) -
        Math.max(0, closer) * 4
      )
    }
    case 'trappy':
      return Math.min(150, Math.max(0, hidden)) * 0.35
    case 'grinder':
      return (
        (queensOff ? 40 : trade ? 20 : 0) +
        (isEndgame(c) && m.piece === 'k' ? centrality(m.to) * 6 : 0) +
        (isEndgame(c) && m.piece === 'p' ? advance * 4 : 0) -
        (/\+/.test(m.san) && !m.captured ? 5 : 0)
      )
  }
}

/** What feels like a sensible move to a person who has not worked anything out yet. */
export function instinct(m: Move, c: MoveContext): number {
  const opening = c.ply < 20
  const back = m.color === 'w' ? '1' : '8'
  let n = 0
  if (m.isKingsideCastle() || m.isQueensideCastle()) n += 45
  if (m.captured) n += 12
  if (/[+#]/.test(m.san)) n += 12
  if (opening) {
    if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === back) n += 24
    if (m.piece === 'n' && (m.to[0] === 'a' || m.to[0] === 'h')) n -= 28
    if (m.piece === 'p') n += 'de'.includes(m.to[0]) ? 20 : 'ah'.includes(m.to[0]) ? -14 : 0
    if (m.piece === 'k' && !m.isKingsideCastle() && !m.isQueensideCastle()) n -= 60
    if (m.piece === 'r') n -= 18
    if (m.piece === 'q') n -= 6
  }
  // Stepping backwards rarely crosses a beginner's mind.
  if (m.piece !== 'k' && !m.captured && (m.color === 'w' ? rankOf(m.to) < rankOf(m.from) : rankOf(m.to) > rankOf(m.from))) n -= 14
  return n
}
