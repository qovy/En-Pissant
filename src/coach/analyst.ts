import { Chess } from 'chess.js'
import type { Engine, Line } from '../engine/engine'
import { haul, passTurn, playUci } from './exchange'
import type { Threat } from './reasons'

/** What the coach knows about a position, scored for the side to move. */
export interface Thought {
  best: Line
  /** The runners-up, so the coach can tell an only move from one of many. */
  others: Line[]
  score: number
}

/** Moves to a forced mate, negative when it is against the side to move. Null when there is none. */
export const mateIn = (score: number): number | null =>
  Math.abs(score) > 9000 ? (score > 0 ? 10_000 - score : -10_000 - score) : null

/** Chance of winning in percent. The usual curve that turns engine scores into results. */
export const winChance = (score: number) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * score)) - 1)

export interface Position {
  startFen: string
  moves: string[]
}

/** Asks the engine, at full strength, the questions a coach needs answered. */
export class Analyst {
  constructor(private engine: Engine) {}

  async look(p: Position): Promise<Thought | null> {
    const r = await this.engine.search({ ...p, lines: 3, limit: { depth: 14, moveTimeMs: 1000 } })
    if (!r.lines.length) return null
    return { best: r.lines[0], others: r.lines.slice(1), score: r.lines[0].score }
  }

  /** The position after a move that has not been played yet. */
  async after(p: Position): Promise<Line | null> {
    const r = await this.engine.search({ ...p, limit: { depth: 14, moveTimeMs: 600 } })
    return r.lines[0] ?? null
  }

  /** What the side that just moved would do if it could move again. */
  async threat(fen: string): Promise<Threat | null> {
    const passed = passTurn(fen)
    if (!passed) return null
    const r = await this.engine.search({ startFen: passed, moves: [], limit: { depth: 10, moveTimeMs: 250 } })
    const line = r.lines[0]
    if (!line) return null
    const mate = mateIn(line.score)
    const chess = new Chess(passed)
    const win = haul(passed, line.pv, chess.turn())
    const near = mate !== null && mate > 0 && mate <= 3 ? mate : null
    if (!near && !win) return null
    return { uci: line.move, san: playUci(chess, line.move).san, mate: near, haul: win }
  }

  stop() {
    this.engine.stop()
  }
}
