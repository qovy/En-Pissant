import { Chess } from 'chess.js'
import { playUci } from '../coach/exchange'
import { other, type Color, type MoveInput, type Square } from '../core/types'

export interface Puzzle {
  id: string
  /** The position before the opponent's last move, which is `moves[0]`. */
  fen: string
  /** Opponent, you, opponent, you… Always ends with your move. */
  moves: string[]
  rating: number
  themes: string[]
}

/** A puzzle being solved. Never changed in place. */
export interface Attempt {
  puzzle: Puzzle
  fen: string
  /** How many of the puzzle's moves are on the board. */
  played: number
  lastMove: { from: Square; to: Square } | null
  solved: boolean
}

export const sideOf = (p: Puzzle): Color => other(p.fen.split(' ')[1] as Color)
const squares = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square })
export const toUci = (m: MoveInput) => m.from + m.to + (m.promotion ?? '')

export const begin = (puzzle: Puzzle): Attempt => ({ puzzle, fen: puzzle.fen, played: 0, lastMove: null, solved: false })
/** The move you are looking for, or null when it is not your turn. */
export const wanted = (a: Attempt): string | null => (a.solved || a.played % 2 === 0 ? null : a.puzzle.moves[a.played])

function put(a: Attempt, uci: string): Attempt {
  const chess = new Chess(a.fen)
  playUci(chess, uci)
  const played = a.played + 1
  return { ...a, fen: chess.fen(), played, lastMove: squares(uci), solved: played === a.puzzle.moves.length }
}

/** The opponent's next move. */
export const reply = (a: Attempt): Attempt => (a.solved || a.played % 2 ? a : put(a, a.puzzle.moves[a.played]))

/** Your move: the next position when it is right, or null when it is not. Any checkmate is right. */
export function answer(a: Attempt, uci: string): Attempt | null {
  const next = wanted(a)
  if (!next) return null
  if (uci === next) return put(a, uci)
  const chess = new Chess(a.fen)
  playUci(chess, uci)
  return chess.isCheckmate() ? { ...a, fen: chess.fen(), played: a.puzzle.moves.length, lastMove: squares(uci), solved: true } : null
}

/** The position after a wrong move, to show it for a moment. */
export function after(a: Attempt, uci: string): Attempt {
  const chess = new Chess(a.fen)
  playUci(chess, uci)
  return { ...a, fen: chess.fen(), lastMove: squares(uci) }
}

/** The whole puzzle as a game, for opening it in the review. */
export function puzzlePgn(p: Puzzle): string {
  const chess = new Chess(p.fen)
  chess.setHeader('Event', `Puzzle ${p.id}`)
  for (const m of p.moves) playUci(chess, m)
  return chess.pgn()
}
