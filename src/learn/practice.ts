import { Chess, type Move } from 'chess.js'
import { toUci } from '../puzzles/attempt'
import { playUci } from '../coach/exchange'
import { resultOnBoard } from '../core/rules'
import type { MoveInput } from '../core/types'
import { HOLD, onTrack, sideOf, type Drill } from './drills'

export interface Ending {
  ok: boolean
  text: string
}

/** One go at an endgame. Never changed in place. */
export interface Practice {
  drill: Drill
  /** Moves so far, in e2e4 form. */
  moves: string[]
  fen: string
  last: Move | null
  over: Ending | null
  /** Your last move let the goal slip away. */
  slipped: boolean
  /** You took a move back, asked for help, or played on after a slip. */
  helped: boolean
}

const board = (drill: Drill, moves: string[]) => {
  const chess = new Chess(drill.fen)
  let last: Move | null = null
  for (const m of moves) last = playUci(chess, m)
  return { chess, last }
}

export const start = (drill: Drill): Practice => ({ drill, moves: [], fen: drill.fen, last: null, over: null, slipped: false, helped: false })
export const yourTurn = (p: Practice) => !p.over && p.fen.split(' ')[1] === sideOf(p.drill)
/** Your own moves so far. You always begin. */
export const played = (p: Practice) => Math.ceil(p.moves.length / 2)

const queens = (fen: string, side: string) => (fen.split(' ')[0].match(side === 'w' ? /Q/g : /q/g) ?? []).length

function ending(drill: Drill, chess: Chess, own: number): Ending | null {
  const you = sideOf(drill)
  const result = resultOnBoard(chess)
  if (result) {
    if (result.winner === you) return { ok: true, text: 'Checkmate. Well done!' }
    if (result.winner) return { ok: false, text: 'Checkmate, and you are on the wrong side of it.' }
    const how = chess.isStalemate() ? 'Stalemate' : chess.isThreefoldRepetition() ? 'The same position three times' : chess.isInsufficientMaterial() ? 'Nobody can win any more' : 'Fifty moves without progress'
    return drill.goal === 'draw' ? { ok: true, text: `${how}. You held it!` } : { ok: false, text: `${how}. That is only a draw.` }
  }
  if (chess.turn() !== you) return null
  // The new queen has survived the reply.
  if (drill.untilQueen && queens(chess.fen(), you) > queens(drill.fen, you)) return { ok: true, text: 'You have a queen, and nobody can take her. Won!' }
  if (drill.goal === 'draw' && own >= HOLD) return { ok: true, text: `You held out for ${HOLD} moves. That is a draw.` }
  return null
}

/** Your move or the engine's. */
export function put(p: Practice, uci: string): Practice {
  const moves = [...p.moves, uci]
  const { chess, last } = board(p.drill, moves)
  return { ...p, moves, fen: chess.fen(), last, over: ending(p.drill, chess, Math.ceil(moves.length / 2)), slipped: false }
}
export const putMove = (p: Practice, m: MoveInput) => put(p, toUci(m))

/** Looks at your move with the engine's eyes. `score` is from the engine's side, which is to move. */
export const judge = (p: Practice, score: number): Practice => (p.over ? p : { ...p, slipped: !onTrack(p.drill, -score) })

/** Back to before your last move. */
export function takeBack(p: Practice): Practice {
  const moves = p.moves.slice(0, p.moves.length - (p.fen.split(' ')[1] === sideOf(p.drill) ? 2 : 1))
  const { chess, last } = board(p.drill, moves)
  return { ...p, moves, fen: chess.fen(), last, over: null, slipped: false, helped: true }
}
