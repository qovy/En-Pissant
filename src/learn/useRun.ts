import { useCallback, useEffect, useState } from 'react'
import type { MoveInput, Square } from '../core/types'
import { playSound } from '../sound/sound'
import { advance, begin, move, shown, tap, waiting, wanted, type Outcome, type Run } from './run'
import type { Step } from './types'

const men = (fen: string) => fen.split(' ')[0].replace(/[^a-z]/gi, '').length

/** One step of a lesson on the board, with the other side's moves and wrong tries shown at a natural pace. */
export function useRun(step: Step, onMistake: () => void) {
  const [run, setRun] = useState<Run>(() => begin(step))
  /** A wrong move, shown for a moment, or a wrong square. */
  const [wrong, setWrong] = useState<{ fen: string; at: Square; lastMove: Run['lastMove'] } | null>(null)
  const [showing, setShowing] = useState(false)

  const put = useCallback((from: Run, to: Run) => {
    if (to.fen !== from.fen) playSound(men(to.fen) < men(from.fen) ? 'capture' : 'move')
    if (to.done) playSound('solved')
    setRun(to)
  }, [])

  useEffect(() => {
    if (wrong || run.done || !(waiting(run) || (showing && wanted(run)))) return
    const t = setTimeout(() => put(run, advance(run)), run.played === 0 && !showing ? 600 : showing ? 800 : 400)
    return () => clearTimeout(t)
  }, [run, wrong, showing, put])

  useEffect(() => {
    if (!wrong) return
    const t = setTimeout(() => setWrong(null), 800)
    return () => clearTimeout(t)
  }, [wrong])

  const settle = ([next, how]: [Run, Outcome], miss: () => NonNullable<typeof wrong>) => {
    if (how !== 'wrong') return put(run, next)
    playSound('refuse')
    setRun(next)
    setWrong(miss())
    onMistake()
  }

  return {
    run,
    wrong,
    showing,
    free: !run.done && !wrong && !showing && !waiting(run),
    move: (m: MoveInput) => settle(move(run, m), () => ({ ...shown(run, m), at: m.to })),
    tap: (sq: Square) => {
      // Squares already found do not count against you.
      if (step.kind === 'tap' && step.squares.includes(sq) && !run.left.includes(sq)) return
      settle(tap(run, sq), () => ({ fen: run.fen, at: sq, lastMove: null }))
    },
    /** Plays the answer, or fills in the squares. */
    show: () => (step.kind === 'tap' ? put(run, { ...run, left: [], done: true }) : setShowing(true)),
    finish: () => put(run, { ...run, done: true }),
    again: () => (setWrong(null), setShowing(false), setRun(begin(step))),
  }
}
