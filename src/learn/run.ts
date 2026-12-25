import { Chess, type Move } from 'chess.js'
import { other, type Color, type MoveInput, type Square } from '../core/types'
import type { Step } from './types'

/** Where someone is within one step. Never changed in place. */
export interface Run {
  step: Step
  fen: string
  lastMove: { from: Square; to: Square } | null
  /** Drops still to collect, or squares still to find. */
  left: Square[]
  /** Moves of the line on the board, or moves made so far when collecting. */
  played: number
  done: boolean
  /** What to say about the last wrong try. */
  say: string | null
}

export type Outcome = 'right' | 'wrong' | 'done'

export const open = (fen: string) => new Chess(fen, { skipValidation: true })
const flip = (fen: string, turn: Color) => {
  const p = fen.split(' ')
  return [p[0], turn, p[2], '-', p[4], p[5]].join(' ')
}
export const turnOf = (fen: string) => fen.split(' ')[1] as Color

export function begin(step: Step): Run {
  const left = step.kind === 'collect' ? step.drops : step.kind === 'tap' ? step.squares : []
  return { step, fen: step.fen, lastMove: null, left, played: 0, done: step.kind === 'show', say: null }
}

/** The side you play, which is also the side the board is seen from. */
export function sideOf(step: Step): Color {
  if (step.side) return step.side
  const turn = turnOf(step.fen)
  return step.kind === 'find' && step.lead ? other(turn) : turn
}

const mine = (run: Run) => run.step.kind === 'find' && (run.played % 2 === 0) !== !!run.step.lead
/** The move to find now, or null when it is not your turn. */
export const wanted = (run: Run): string | null => (run.step.kind === 'find' && !run.done && mine(run) ? run.step.line[run.played] : null)
/** Other moves that solve it now. */
export const alsoNow = ({ step, played }: Run): string[] => (step.kind === 'find' && step.also?.[played >> 1]) || []
/** Whether the other side has a move to make. */
export const waiting = (run: Run) => run.step.kind === 'find' && !run.done && !mine(run)

const placed = (run: Run, chess: Chess, m: Move): Run => ({ ...run, fen: chess.fen(), lastMove: { from: m.from, to: m.to }, played: run.played + 1, say: null })

/** The other side's next move, or yours when the answer is being shown. */
export function advance(run: Run): Run {
  if (run.step.kind !== 'find' || run.done) return run
  const chess = open(run.fen)
  const next = placed(run, chess, chess.move(run.step.line[run.played]))
  return { ...next, done: next.played === run.step.line.length }
}

const plain = (san: string) => san.replace(/[+#]/g, '')

export function move(run: Run, input: MoveInput): [Run, Outcome] {
  const { step } = run
  if (run.done) return [run, 'wrong']
  const chess = open(run.fen)
  const m = chess.move(input)
  if (step.kind === 'collect') {
    const left = run.left.filter((sq) => sq !== m.to)
    // Nobody answers, so it is your turn again.
    const next = { ...placed(run, chess, m), fen: flip(chess.fen(), m.color), left, done: !left.length }
    return [next, next.done ? 'done' : 'right']
  }
  if (step.kind !== 'find' || !wanted(run)) return [run, 'wrong']
  const next = placed(run, chess, m)
  if (plain(m.san) === plain(wanted(run)!)) return next.played === step.line.length ? [{ ...next, done: true }, 'done'] : [next, 'right']
  // Another way to mate, or another move known to be as good, ends the exercise just as well.
  if (chess.isCheckmate() || alsoNow(run).some((s) => plain(s) === plain(m.san))) return [{ ...next, played: step.line.length, done: true }, 'done']
  return [{ ...run, say: step.wrong?.[plain(m.san)] ?? null }, 'wrong']
}

export function tap(run: Run, sq: Square): [Run, Outcome] {
  if (run.step.kind !== 'tap' || run.done) return [run, 'wrong']
  if (!run.left.includes(sq)) return [run, 'wrong']
  const left = run.left.filter((s) => s !== sq)
  return [{ ...run, left, done: !left.length }, left.length ? 'right' : 'done']
}

/** The position after a wrong move, to show it for a moment. */
export function shown(run: Run, input: MoveInput): { fen: string; lastMove: { from: Square; to: Square } } {
  const chess = open(run.fen)
  chess.move(input)
  return { fen: chess.fen(), lastMove: { from: input.from, to: input.to } }
}

/** The squares of the move to find now, for hints. */
export function hintMove(run: Run): { from: Square; to: Square } | null {
  const san = wanted(run)
  if (!san) return null
  const m = open(run.fen).move(san)
  return { from: m.from, to: m.to }
}

/** Fewest moves that pick up every drop. Used by the tests to check the lessons, and for hints. */
export function fewest(fen: string, drops: Square[]): MoveInput[] | null {
  const side = turnOf(fen)
  let front: { fen: string; left: Square[]; path: MoveInput[] }[] = [{ fen, left: drops, path: [] }]
  const seen = new Set<string>()
  for (let depth = 0; front.length && depth < 14; depth++) {
    const next: typeof front = []
    for (const at of front) {
      for (const m of open(at.fen).moves({ verbose: true })) {
        const left = at.left.filter((s) => s !== m.to)
        const path = [...at.path, { from: m.from, to: m.to, ...(m.promotion && { promotion: m.promotion as MoveInput['promotion'] }) }]
        if (!left.length) return path
        const after = flip(m.after, side)
        const key = after.split(' ')[0] + left.join()
        if (seen.has(key)) continue
        seen.add(key)
        next.push({ fen: after, left, path })
      }
    }
    front = next
  }
  return null
}
