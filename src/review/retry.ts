import { Chess } from 'chess.js'
import { winChance } from '../coach/analyst'
import { playUci } from '../coach/exchange'
import type { Line } from '../engine/engine'
import { LIMITS, type Eval } from './grade'
import { finished } from './review'

export interface Attempt {
  /** `close` is better than the move from the game, but something stronger exists. */
  verdict: 'best' | 'right' | 'close' | 'wrong'
  after: Eval
}

/** Judges a move found in "Retry your mistakes". Any move that keeps the advantage counts, not only the engine's favourite. */
export async function judgeAttempt(p: {
  startFen: string
  /** The moves before the mistake. */
  moves: string[]
  uci: string
  before: Eval
  /** Winning chances the move in the game gave away. */
  gameLoss: number
  ask: (startFen: string, moves: string[]) => Promise<{ lines: Line[] }>
}): Promise<Attempt> {
  const { startFen, moves, uci, before, gameLoss, ask } = p
  const chess = new Chess(startFen)
  for (const m of [...moves, uci]) playUci(chess, m)
  const over = finished(chess)
  const isBest = before.lines[0]?.move === uci
  let after = over
  if (!after) {
    const { lines } = await ask(startFen, [...moves, uci])
    after = { score: lines[0]?.score ?? 0, lines }
  }
  if (isBest) return { verdict: 'best', after }
  const loss = winChance(before.score) - winChance(-after.score)
  return { after, verdict: loss < LIMITS.inaccuracy ? 'right' : loss < LIMITS.mistake && loss < gameLoss - 3 ? 'close' : 'wrong' }
}
