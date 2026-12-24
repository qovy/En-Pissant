import { Chess } from 'chess.js'
import { winChance } from '../coach/analyst'
import { loosePieces, passTurn, playUci } from '../coach/exchange'
import { VALUE } from '../core/material'
import type { Color } from '../core/types'
import type { Line } from '../engine/engine'

export const GRADES = ['brilliant', 'best', 'good', 'book', 'forced', 'inaccuracy', 'mistake', 'blunder'] as const
export type Grade = (typeof GRADES)[number]

export const GRADE_INFO: Record<Grade, { name: string; many: string; sign: string; colour: string }> = {
  brilliant: { name: 'brilliant', many: 'Brilliant', sign: '!!', colour: '#2fb3aa' },
  best: { name: 'the best move', many: 'Best', sign: '★', colour: '#8fcf4f' },
  good: { name: 'good', many: 'Good', sign: '✓', colour: '#a9b88a' },
  book: { name: 'a book move', many: 'Book', sign: '≡', colour: '#cdaa72' },
  forced: { name: 'the only legal move', many: 'Forced', sign: '□', colour: '#bfb18b' },
  inaccuracy: { name: 'an inaccuracy', many: 'Inaccuracy', sign: '?!', colour: '#ffd75c' },
  mistake: { name: 'a mistake', many: 'Mistake', sign: '?', colour: '#ff9330' },
  blunder: { name: 'a blunder', many: 'Blunder', sign: '??', colour: '#e8435f' },
}

/** Drop in winning chances, in percent, from which a move counts as each kind of error. */
export const LIMITS = { inaccuracy: 5, mistake: 10, blunder: 15 }

/** What the engine thinks of one position. Scores are for the side to move. */
export interface Eval {
  score: number
  /** Best first. Empty when the game is over here. */
  lines: Line[]
}

export interface GradedMove {
  grade: Grade
  /** Winning chances given away, in percent. */
  loss: number
}

/**
 * Material offered by a move, in pawns: what the opponent could now win by capturing, beyond what
 * the move itself took and what was hanging already.
 */
export function offered(fen: string, uci: string): number {
  const chess = new Chess(fen)
  const m = playUci(chess, uci)
  const worst = (f: string) => Math.max(0, ...loosePieces(f).filter((l) => l.type !== 'p').map((l) => l.gain))
  const passed = passTurn(fen)
  const now = worst(chess.fen()) - (m.captured ? VALUE[m.captured] : 0)
  return now - (passed ? worst(passed) : 0)
}

/** Grades the move played between two positions. */
export function gradeMove(p: { fen: string; uci: string; before: Eval; after: Eval; inBook: boolean }): GradedMove {
  const { fen, uci, before, after, inBook } = p
  const best = before.lines[0]
  const was = winChance(before.score)
  const now = winChance(-after.score)
  const loss = uci === best?.move ? 0 : Math.max(0, was - now)
  if (loss >= LIMITS.inaccuracy)
    return { loss, grade: loss >= LIMITS.blunder ? 'blunder' : loss >= LIMITS.mistake ? 'mistake' : 'inaccuracy' }
  // A few named traps end in checkmate, and that deserves better than "book".
  if (inBook && after.lines.length) return { loss, grade: 'book' }
  if (new Chess(fen).moves().length === 1) return { loss: 0, grade: 'forced' }
  // Brilliant: a real sacrifice that works, when nothing simpler was winning just as easily.
  const other = before.lines.find((l) => l.move !== uci)
  if (loss < 2 && now >= 45 && (!other || winChance(other.score) < 90) && offered(fen, uci) >= 2)
    return { loss, grade: 'brilliant' }
  return { loss, grade: uci === best?.move ? 'best' : 'good' }
}

/** Accuracy of one move from the winning chances it gave away. The formula is the one Lichess publishes. */
export const moveAccuracy = (loss: number) => Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669))

const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length

/**
 * Accuracy over a game, 0 to 100, or null without moves to judge. Moves in sharp stretches count
 * more, and the harmonic mean makes one terrible move hurt as it should. Also Lichess's method.
 */
export function gameAccuracy(evals: Eval[], graded: (GradedMove | null)[], side: Color, first: Color): number | null {
  // Winning chances for White after each move.
  const white = evals.map((e, i) => {
    const w = winChance(e.score)
    return (i % 2 === 0) === (first === 'w') ? w : 100 - w
  })
  const size = Math.min(8, Math.max(2, Math.floor(graded.length / 10)))
  const rated: { accuracy: number; weight: number }[] = []
  graded.forEach((g, i) => {
    if (!g || g.grade === 'forced' || ((i % 2 === 0) === (first === 'w') ? 'w' : 'b') !== side) return
    const from = Math.max(0, Math.min(i + 1 - Math.floor(size / 2), white.length - size))
    const window = white.slice(from, from + size)
    const m = mean(window)
    const spread = Math.sqrt(mean(window.map((v) => (v - m) ** 2)))
    rated.push({ accuracy: moveAccuracy(g.loss), weight: Math.min(12, Math.max(0.5, spread)) })
  })
  if (!rated.length) return null
  const weighted = rated.reduce((s, r) => s + r.accuracy * r.weight, 0) / rated.reduce((s, r) => s + r.weight, 0)
  const harmonic = rated.length / rated.reduce((s, r) => s + 1 / Math.max(1, r.accuracy), 0)
  return (weighted + harmonic) / 2
}
