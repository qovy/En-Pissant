import { Chess } from 'chess.js'
import { VALUE } from '../core/material'
import { other, type Color, type PieceSymbol, type Square } from '../core/types'

/** Plays a move written as e2e4 or e7e8q. Throws when it is illegal. */
export const playUci = (chess: Chess, uci: string) =>
  chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })

/** The same position with the other side to move, or null when passing would leave a king in check. */
export function passTurn(fen: string): string | null {
  const p = fen.split(' ')
  const passing = p[1] as Color
  p[1] = other(passing)
  p[3] = '-'
  const chess = new Chess(p.join(' '))
  const king = chess.findPiece({ type: 'k', color: passing })[0]
  return !king || chess.isAttacked(king, other(passing)) ? null : chess.fen()
}

/** What the side to move gains, in pawns, by starting to capture on a square and swapping pieces off there. */
export function exchange(chess: Chess, square: Square): number {
  const attackers = chess
    .attackers(square, chess.turn())
    .map((from) => ({ from, cost: cost(chess.get(from)!.type) }))
    // Cheapest attacker first, the king last.
    .sort((a, b) => a.cost - b.cost)
  for (const { from } of attackers) {
    let m
    try {
      // The promotion only matters to pawns reaching the last row.
      m = chess.move({ from, to: square, promotion: 'q' })
    } catch {
      // Pinned, or a king stepping into check.
      continue
    }
    const gain = VALUE[m.captured!] + (m.promotion ? VALUE.q - 1 : 0)
    const reply = exchange(chess, square)
    chess.undo()
    return Math.max(0, gain - reply)
  }
  return 0
}
const cost = (p: PieceSymbol) => (p === 'k' ? 99 : VALUE[p])

export interface Loose {
  square: Square
  type: PieceSymbol
  /** What taking it would win, in pawns. */
  gain: number
}

/** Pieces the side to move could take at a profit. */
export function loosePieces(fen: string): Loose[] {
  // One remark asks about the same few positions many times over.
  const known = recent.get(fen)
  if (known) return known
  if (recent.size > 200) recent.clear()
  const found = findLoose(fen)
  recent.set(fen, found)
  return found
}
const recent = new Map<string, Loose[]>()

function findLoose(fen: string): Loose[] {
  const chess = new Chess(fen)
  const me = chess.turn()
  const out: Loose[] = []
  for (const row of chess.board())
    for (const p of row) {
      if (!p || p.color === me || p.type === 'k') continue
      const gain = exchange(chess, p.square)
      if (gain > 0) out.push({ square: p.square, type: p.type, gain })
    }
  return out
}

/** A piece that was captured on the move before. */
export interface Taken {
  square: Square
  type: PieceSymbol
}

export interface Haul {
  /** Material won, in pawns. */
  net: number
  /** What was taken and what it cost, with equal swaps left out. */
  won: PieceSymbol[]
  lost: PieceSymbol[]
  promoted: PieceSymbol | null
  /** The moves up to the point where it is all counted. */
  sans: string[]
  /** Where the first capture or promotion by the winning side happens: its place in the line, from 1. */
  startsAt: number
  square: Square
}

/** Longer lines are too uncertain to promise anything about. */
const HORIZON = 7
/** The moves after that promise nothing, but they can show that the other side wins it all back. */
const VETO = 13

/**
 * What `side` has won by the end of a line. It is counted each time the other side is to move, less
 * whatever could still be taken back, and it must hold from then on. Null when nothing solid is won,
 * or when the winning starts so late that the first move cannot take the credit.
 *
 * When the line starts by taking back, `debt` is what was just lost, so half a swap is not a win.
 */
export function haul(fen: string, line: string[], side: Color, debt?: Taken | null): Haul | null {
  const chess = new Chess(fen)
  const won: PieceSymbol[] = []
  const lost: PieceSymbol[] = []
  let promoted: PieceSymbol | null = null
  let net = 0
  const sans: string[] = []
  if (debt && side === chess.turn() && line[0]?.slice(2, 4) === debt.square) {
    net = -VALUE[debt.type]
    lost.push(debt.type)
  }
  const counts: (Haul & { owed: number })[] = []
  let start: { startsAt: number; square: Square } | null = null
  for (let i = 0; i < Math.min(line.length, VETO); i++) {
    let m
    try {
      m = playUci(chess, line[i])
    } catch {
      break
    }
    sans.push(m.san)
    const mine = m.color === side
    const value = (m.captured ? VALUE[m.captured] : 0) + (m.promotion ? VALUE[m.promotion] - 1 : 0)
    net += mine ? value : -value
    if (mine && value && !start) start = { startsAt: i + 1, square: m.to }
    if (m.captured) (mine ? won : lost).push(m.captured)
    if (m.promotion && mine) promoted = m.promotion as PieceSymbol
    if (!mine) continue
    // A pawn about to promote is a loss that captures alone do not show.
    const owed = line[i + 1]?.[4] ? 9 : Math.max(0, ...loosePieces(chess.fen()).map((l) => l.gain))
    counts.push({ net: net - owed, owed, ...cancel(won, lost), promoted, sans: [...sans], ...(start ?? { startsAt: 99, square: m.to }) })
  }
  const from = counts.findIndex((c, i) => c.net >= 1 && counts.slice(i).every((l) => l.net >= 1))
  if (from < 0) return null
  const rest = counts.slice(from).filter((c) => c.sans.length <= HORIZON)
  if (!rest.length) return null
  // Promise only the least that is there, at a moment when nothing is left hanging.
  const least = Math.min(...rest.map((c) => c.net))
  const found = rest.find((c) => c.net === least && !c.owed)
  if (!found || found.startsAt > 4) return null
  // A single pawn several moves away is too thin to build an explanation on.
  if (found.sans.length > 3 && found.net < 2) return null
  const { owed: _, ...result } = found
  return result
}

/** Strikes out like for like. A knight and a bishop count as equal. */
function cancel(won: PieceSymbol[], lost: PieceSymbol[]) {
  const w = [...won]
  const l: PieceSymbol[] = []
  for (const p of lost) {
    const same = w.indexOf(p)
    const i = same >= 0 ? same : w.findIndex((x) => p !== 'p' && VALUE[x] === VALUE[p])
    if (i >= 0) w.splice(i, 1)
    else l.push(p)
  }
  return { won: w, lost: l }
}
