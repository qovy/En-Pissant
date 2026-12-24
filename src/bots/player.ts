import type { Engine } from '../engine/engine'
import { LIMITER_MAX, LIMITER_MIN, styledMove, WEAK_DEPTH, weakMove, type Rng } from './brain'
import { bookMove } from './openings'
import type { Bot } from './types'

export interface Decision {
  move: string | null
  /** Engine score for the bot before and after its choice. Null for moves played from memory. */
  before: number | null
  after: number | null
}

type Mind = Pick<Bot, 'elo' | 'style' | 'openings'>

/** Decides one move for a bot. The app and the strength tests both use exactly this. */
export async function decide(
  engine: Engine,
  bot: Mind,
  game: { startFen: string; moves: string[]; fen: string; searchMs: number; hurry?: boolean },
  rng: Rng = Math.random,
): Promise<Decision> {
  const { startFen, moves, fen, searchMs, hurry } = game
  const ply = moves.length
  const book = bookMove(bot.openings, fen, ply, bot.elo, rng)
  if (book) return { move: book, before: null, after: null }

  const weak = bot.elo < LIMITER_MIN
  const unlimited = bot.elo > LIMITER_MAX
  const result = await engine.search({
    startFen,
    moves,
    limit: weak ? { depth: hurry ? 3 : WEAK_DEPTH } : { moveTimeMs: searchMs },
    lines: weak ? 256 : unlimited ? 1 : 5,
    elo: weak || unlimited ? undefined : bot.elo,
  })
  if (!result.move) return { move: null, before: null, after: null }
  const s = { fen, ply, elo: bot.elo, style: bot.style, candidates: result.candidates, rng }
  const move = weak ? weakMove(s) : styledMove(s, result.move)
  return { move, before: result.score, after: result.candidates.find((c) => c.move === move)?.scores.at(-1) ?? null }
}
