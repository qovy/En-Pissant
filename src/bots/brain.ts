import { Chess, type Move } from 'chess.js'
import { VALUE } from '../core/material'
import { boardMap } from '../core/rules'
import type { Color } from '../core/types'
import { contextOf, instinct, isEndgame, styleBonus } from './taste'
import type { Style } from './types'

/** One legal move with the engine's score for it at depth 1, 2, 3 and so on, from the mover's side. */
export interface Candidate {
  move: string
  scores: number[]
}

/** The range Stockfish's own strength limiter covers. Below it, the model in this file takes over. */
export const LIMITER_MIN = 1320
export const LIMITER_MAX = 3190
/** Depth of the search the weak model looks at. */
export const WEAK_DEPTH = 6

export type Rng = () => number

const gauss = (rng: Rng) => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Past a decisive lead, more of it means little to a person. Mates stay on top. */
const feel = (cp: number) => (Math.abs(cp) >= 9000 ? Math.sign(cp) * 1600 : 900 * Math.tanh(cp / 900))

export interface Skill {
  /** Average number of plies this player sees ahead. */
  vision: number
  /** Moves per turn whose consequences are simply overlooked. */
  lapses: number
  /** Spread of misjudgement, in centipawns. */
  noise: number
}

/** Tuned by matches between bots. See tests/strength. */
export function skillOf(elo: number): Skill {
  const t = Math.min(1, Math.max(0, (elo - 200) / (LIMITER_MIN - 200)))
  // People improve fastest at the start, so the first few hundred points change the most.
  return { vision: lerp(-1, 2.38, t ** 0.7), lapses: lerp(9, 1.56, t ** 0.5), noise: lerp(260, 93, t ** 0.5) }
}

export interface Situation {
  fen: string
  ply: number
  elo: number
  style: Style
  candidates: Candidate[]
  rng: Rng
}

function moveTable(fen: string) {
  const table = new Map<string, Move>()
  for (const m of new Chess(fen).moves({ verbose: true })) table.set(m.lan, m)
  return table
}

/**
 * Chooses like a person of the given rating. Every move has a real engine score at each depth. The
 * player only sees as deep as their rating allows, so they walk into tactics that start one move
 * further on, and now and then they overlook a reply completely and hang something. They then play
 * whatever looks best to them. Mistakes therefore always have a reason. None are random.
 */
export function weakMove({ fen, ply, elo, style, candidates, rng }: Situation): string {
  const table = moveTable(fen)
  const list = candidates.filter((c) => table.has(c.move) && c.scores.length)
  if (list.length < 2) return list[0]?.move ?? candidates[0].move
  const ctx = contextOf(boardMap(fen), fen.split(' ')[1] as Color, ply)
  const skill = skillOf(elo)
  // Grinders are clearly better once the board empties.
  const boost = style === 'grinder' ? (isEndgame(ctx) ? 0.8 : -0.1) : 0
  const sees = Math.round(Math.min(WEAK_DEPTH, Math.max(0, skill.vision + boost + gauss(rng) * 0.9)))
  const lapse = Math.min(0.5, skill.lapses / list.length)

  const glance = list.map((c) => feel(c.scores[0])).sort((a, b) => a - b)
  // What the position seems worth before looking at anything in particular.
  const normal = glance[Math.floor(glance.length * 0.75)]

  let best = list[0]
  let bestValue = -Infinity
  for (const c of list) {
    const m = table.get(c.move)!
    const blind = sees === 0 || rng() < lapse
    const at = c.scores[Math.min(sees, c.scores.length) - 1]
    const seen = blind
      ? // Notices what it takes, not what can be taken back.
        normal + (m.captured ? VALUE[m.captured] * 45 : 0) + (m.promotion === 'q' ? 300 : 0)
      : feel(at)
    const hidden = c.scores.at(-1)! - c.scores[0]
    const value =
      seen + gauss(rng) * skill.noise + instinct(m, ctx) * lerp(1.4, 0.4, elo / LIMITER_MIN) + styleBonus(m, style, ctx, hidden)
    if (value > bestValue) {
      bestValue = value
      best = c
    }
  }
  return best.move
}

/**
 * From 1320 up, Stockfish itself decides how well to play. If its candidates include a move of the
 * same quality that suits the bot's style better, that one is played instead.
 */
export function styledMove({ fen, ply, elo, style, candidates }: Omit<Situation, 'rng'>, chosen: string): string {
  if (style === 'balanced' || elo > LIMITER_MAX) return chosen
  const last = (c: Candidate) => c.scores.at(-1)!
  const own = candidates.find((c) => c.move === chosen)
  if (!own?.scores.length) return chosen
  const margin = lerp(28, 12, Math.min(1, (elo - LIMITER_MIN) / 1700))
  const table = moveTable(fen)
  const ctx = contextOf(boardMap(fen), fen.split(' ')[1] as Color, ply)
  let best = chosen
  let bestBonus = -Infinity
  for (const c of candidates) {
    const m = table.get(c.move)
    if (!m || !c.scores.length || Math.abs(last(c) - last(own)) > margin) continue
    const bonus = styleBonus(m, style, ctx, last(c) - c.scores[0]) + (c.move === chosen ? 1 : 0)
    if (bonus > bestBonus) {
      bestBonus = bonus
      best = c.move
    }
  }
  return best
}
