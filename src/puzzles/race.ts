import type { Rng } from '../bots/brain'
import type { Bot } from '../bots/types'
import { decide } from '../bots/player'
import type { Engine } from '../engine/engine'
import { answer, begin, reply, wanted, type Puzzle } from './attempt'

/** What a miss costs in the timed modes. */
export const PENALTY = 10_000
export const LIVES = 3

/** Every race starts easy and climbs. The number is how many puzzles have been answered. */
export const ladder = (n: number) => Math.min(2900, 450 + 60 * n)

/** One side of a race: its score and its clock, or its lives. */
export class Racer {
  score = 0
  misses: Puzzle[] = []
  answered = 0
  private endsAt: number | null

  constructor(ms: number | null, private lives: number | null, now: number) {
    this.endsAt = ms === null ? null : now + ms
  }
  left(now: number): number | null {
    return this.endsAt === null ? null : Math.max(0, this.endsAt - now)
  }
  livesLeft(): number | null {
    return this.lives === null ? null : Math.max(0, this.lives - this.misses.length)
  }
  over(now: number): boolean {
    return this.left(now) === 0 || this.livesLeft() === 0
  }
  /** Ignored once the race is over, so a last-moment click changes nothing. */
  book(puzzle: Puzzle, ok: boolean, now: number) {
    if (this.over(now)) return
    this.answered++
    if (ok) this.score++
    else {
      this.misses.push(puzzle)
      if (this.endsAt !== null) this.endsAt -= PENALTY
    }
  }
}

/** Lets a bot really solve a puzzle, with the same brain it plays with. */
export async function botSolves(engine: Engine, bot: Bot, puzzle: Puzzle, rng: Rng = Math.random): Promise<boolean> {
  let a = reply(begin(puzzle))
  while (!a.solved) {
    const { move } = await decide(engine, { ...bot, openings: [] }, { startFen: puzzle.fen, moves: puzzle.moves.slice(0, a.played), fen: a.fen, searchMs: 100 }, rng)
    const next = move && wanted(a) ? answer(a, move) : null
    if (!next) return false
    a = reply(next)
  }
  return true
}

/** How long a bot takes over a puzzle: quick when it is easy for its rating, slow when it is hard. */
export function botTime(elo: number, puzzle: Puzzle, rng: Rng): number {
  const moves = Math.floor(puzzle.moves.length / 2)
  const each = 3200 * 2 ** ((puzzle.rating - elo) / 700) * (0.6 + rng() * 0.8)
  return Math.round(1200 + moves * Math.min(11_000, Math.max(1100, each)))
}
