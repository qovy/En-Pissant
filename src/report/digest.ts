import { loosePieces, playUci } from '../coach/exchange'
import { Chess } from 'chess.js'
import { VALUE } from '../core/material'
import type { Color } from '../core/types'
import { inDays, STEPS } from '../puzzles/progress'
import { moveAccuracy, offered, type Eval } from '../review/grade'
import type { Review } from '../review/review'
import { makeStore } from '../storage/store'

export const KINDS = {
  'missed-mate': { name: 'Missed a checkmate', theme: 'mateIn2' },
  'allowed-mate': { name: 'Walked into checkmate', theme: 'defensiveMove' },
  'gave-away': { name: 'Left material to be taken', theme: 'hangingPiece' },
  'missed-win': { name: 'Did not take what was free', theme: 'hangingPiece' },
  other: { name: 'Harder to see', theme: 'middlegame' },
} as const
export type Kind = keyof typeof KINDS

export interface Mistake {
  /** Moves played before it. */
  at: number
  kind: Kind
  loss: number
  /** What the engine said before the move: the score, and the best lines. */
  before: [score: number, lines: [number, string][]]
  /** Place in STEPS, and when it comes back. A mistake never practised is due at once. */
  step: number
  due: number
  learnt?: boolean
}

export const PHASES = ['Opening', 'Middlegame', 'Endgame'] as const

/** What stays of a review once the details are gone. Always about your own moves. */
export interface Digest {
  eco: string
  opening: string
  accuracy: number
  theirs: number
  /** Accuracy of your moves added up, and how many moves that was, for each part of the game. */
  phases: [sum: number, moves: number][]
  mistakes: Mistake[]
}

/** The first ten moves are the opening. The endgame starts when at most six pieces are left besides kings and pawns. */
export function phaseAt(fen: string): 0 | 1 | 2 {
  const [board, , , , , move] = fen.split(' ')
  if ((board.match(/[qrbn]/gi) ?? []).length <= 6) return 2
  return Number(move) <= 10 ? 0 : 1
}

const MATE = 9000

/** Sorts a mistake by what can be shown on the board. */
export function kindOf(fen: string, uci: string, before: Eval, after: Eval): Kind {
  if (before.score > MATE && after.score > -MATE) return 'missed-mate'
  if (after.score > MATE && before.score > -MATE) return 'allowed-mate'
  const best = before.lines[0]?.move
  if (best && best !== uci) {
    const chess = new Chess(fen)
    const free = loosePieces(fen).find((l) => l.square === best.slice(2, 4) && l.gain >= 2)
    const taken = playUci(chess, uci).captured
    if (free && (taken ? VALUE[taken] : 0) < free.gain) return 'missed-win'
  }
  return offered(fen, uci) >= 2 ? 'gave-away' : 'other'
}

export function digest(review: Review, you: Color): Digest | null {
  const [accuracy, theirs] = [review.accuracy(you), review.accuracy(you === 'w' ? 'b' : 'w')]
  if (accuracy === null) return null
  const phases: Digest['phases'] = [[0, 0], [0, 0], [0, 0]]
  review.graded.forEach((g, i) => {
    if (!g || g.grade === 'forced' || review.sideOf(i) !== you) return
    const p = phases[phaseAt(review.fens[i])]
    p[0] += moveAccuracy(g.loss)
    p[1]++
  })
  const opening = review.openingAt(review.ucis.length)
  const round = (n: number) => Math.round(n * 10) / 10
  return {
    eco: opening?.eco ?? '',
    opening: opening?.name ?? '',
    accuracy: round(accuracy),
    theirs: round(theirs ?? 0),
    phases: phases.map(([s, n]) => [round(s), n]),
    mistakes: review.mistakes(you).map((at) => {
      const before = review.evals[at]!
      return {
        at,
        kind: kindOf(review.fens[at], review.ucis[at], before, review.evals[at + 1]!),
        loss: round(review.graded[at]!.loss),
        before: [before.score, before.lines.slice(0, 2).map((l) => [l.score, l.pv.join(' ')])],
        step: 0,
        due: 0,
      }
    }),
  }
}

/** Books one more try. Found without help, it stays away longer each time. */
export function practised(m: Mistake, alone: boolean, now: number): Mistake {
  if (!alone) return { ...m, step: 0, due: inDays(now, STEPS[0]), learnt: false }
  if (m.due > now || m.learnt) return m
  return m.step >= STEPS.length ? { ...m, learnt: true } : { ...m, step: m.step + 1, due: inDays(now, STEPS[m.step]) }
}

export type Digests = Record<string, Digest>
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/

const readMistake = (raw: unknown): Mistake | null => {
  const m = raw as Mistake | null
  if (!m || ![m.at, m.loss, m.step, m.due].every(isNum) || !Object.hasOwn(KINDS, m.kind) || !Array.isArray(m.before) || !isNum(m.before[0]) || !Array.isArray(m.before[1]) || !m.before[1].length) return null
  const lines = m.before[1].every((l) => Array.isArray(l) && isNum(l[0]) && typeof l[1] === 'string' && l[1].split(' ').every((u) => UCI.test(u)))
  return lines ? { at: m.at, kind: m.kind, loss: m.loss, before: m.before, step: Math.min(STEPS.length, Math.max(0, Math.round(m.step))), due: m.due, ...(m.learnt === true && { learnt: true }) } : null
}

/** Saved data can be old or damaged. Whatever does not make sense is left out, and that game is simply checked again. */
export function readDigests(raw: unknown): Digests {
  const out: Digests = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [id, v] of Object.entries(raw)) {
    const d = v as Digest | null
    if (!d || typeof d.eco !== 'string' || typeof d.opening !== 'string' || !isNum(d.accuracy) || !isNum(d.theirs)) continue
    if (!Array.isArray(d.phases) || d.phases.length !== 3 || !d.phases.every((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1])) || !Array.isArray(d.mistakes)) continue
    out[id] = { eco: d.eco, opening: d.opening, accuracy: d.accuracy, theirs: d.theirs, phases: d.phases, mistakes: d.mistakes.flatMap((m) => readMistake(m) ?? []) }
  }
  return out
}

const store = makeStore('digests', readDigests)
export const { get: getDigests, update: updateDigests, use: useDigests } = store
