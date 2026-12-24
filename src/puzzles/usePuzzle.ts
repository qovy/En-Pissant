import { useCallback, useEffect, useRef, useState } from 'react'
import type { MoveInput } from '../core/types'
import { playSound } from '../sound/sound'
import { after, answer, begin, reply, toUci, wanted, type Attempt, type Puzzle } from './attempt'

const pieces = (fen: string) => fen.split(' ')[0].replace(/[^a-z]/gi, '').length

/** Plays both the opponent's moves and yours on the board, with a natural rhythm. */
export function usePuzzle(puzzle: Puzzle | null, on: { miss: () => void; solve: () => void }, quick = false) {
  const [attempt, setAttempt] = useState<Attempt | null>(() => (puzzle ? begin(puzzle) : null))
  /** A wrong move, shown for a moment. */
  const [wrong, setWrong] = useState<Attempt | null>(null)
  const [revealing, setRevealing] = useState(false)
  const events = useRef(on)
  events.current = on

  const [shown, setShown] = useState(puzzle)
  if (shown !== puzzle) {
    setShown(puzzle)
    setAttempt(puzzle ? begin(puzzle) : null)
    setWrong(null)
    setRevealing(false)
  }

  const put = useCallback((from: Attempt, to: Attempt) => {
    playSound(pieces(to.fen) < pieces(from.fen) ? 'capture' : 'move')
    setAttempt(to)
  }, [])

  // The opponent's moves, and yours too while the solution is being shown.
  useEffect(() => {
    if (!attempt || attempt.solved || wrong) return
    const theirs = attempt.played % 2 === 0
    if (!theirs && !revealing) return
    const wait = revealing ? 750 : attempt.played === 0 ? (quick ? 250 : 550) : quick ? 180 : 350
    const t = setTimeout(() => {
      if (theirs) return put(attempt, reply(attempt))
      put(attempt, answer(attempt, wanted(attempt)!)!)
    }, wait)
    return () => clearTimeout(t)
  }, [attempt, wrong, revealing, quick, put])

  useEffect(() => {
    if (!wrong) return
    const t = setTimeout(() => setWrong(null), 700)
    return () => clearTimeout(t)
  }, [wrong])

  const yourTurn = !!attempt && !!wanted(attempt) && !wrong && !revealing
  return {
    attempt,
    view: wrong ?? attempt,
    wrong: !!wrong,
    yourTurn,
    revealing,
    play(m: MoveInput) {
      if (!attempt || !yourTurn) return
      const uci = toUci(m)
      const next = answer(attempt, uci)
      if (next) {
        put(attempt, next)
        if (next.solved) {
          playSound('solved')
          events.current.solve()
        }
      } else {
        playSound('refuse')
        setWrong(after(attempt, uci))
        events.current.miss()
      }
    },
    reveal: () => {
      setWrong(null)
      setRevealing(true)
    },
  }
}
