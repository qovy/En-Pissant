import type { TimeControl } from '../core/timeControl'
import type { Rng } from './brain'

export interface Pace {
  elo: number
  timeControl: TimeControl
  /** Milliseconds left on the bot's clock, or null without one. */
  left: number | null
  legalMoves: number
  /** The bot can simply take back. People do that almost instantly. */
  recapture: boolean
  ply: number
}

/** How long a bot appears to think, in milliseconds. */
export function thinkTime({ elo, timeControl, left, legalMoves, recapture, ply }: Pace, rng: Rng): number {
  // Most moves are quick and a few are long, as with people.
  const mood = 0.45 + rng() ** 2 * 1.9
  let ms: number
  if (left === null || !timeControl) ms = 1500 * mood
  else {
    const inc = timeControl.incSec * 1000
    // Nobody wants to wait half a minute, even in a slow game.
    const longest = Math.min(9000, 1200 + timeControl.baseSec * 12)
    ms = Math.min(longest, (left / 38 + inc * 0.6) * mood)
  }
  if (legalMoves === 1) ms *= 0.3
  else if (recapture) ms *= 0.45
  else if (ply < 8) ms *= 0.6
  // The very best bots need real time to calculate.
  if (elo >= 2400 && legalMoves > 1 && (left === null || left > 90_000)) ms = Math.max(ms, 700)
  if (left === null) return Math.round(Math.max(250, ms))
  // Always a share of what is left, so the clock can run low but never out.
  return Math.max(10, Math.round(Math.min(Math.max(ms, Math.min(250, left * 0.01)), left * 0.08)))
}

/** Part of that time the engine really spends. Weak settings gain nothing from more, and phones have batteries. */
export function searchTime(elo: number, think: number): number {
  const most = elo < 1800 ? 200 : elo < 2400 ? 500 : elo < 2900 ? 1500 : 4000
  return Math.max(15, Math.min(most, Math.round(think * 0.8)))
}
