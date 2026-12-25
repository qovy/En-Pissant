import { book as bookDeed } from '../career/career'
import { ArrowRight, Eye, Lightbulb, Microscope, RotateCw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Board, EmptyBoard } from '../board/Board'
import { importPgn } from '../core/pgn'
import { colorName, type Square } from '../core/types'
import { Layout } from '../game/Layout'
import { openReplay } from '../pages/replayState'
import { go } from '../router'
import { Say } from '../ui/Say'
import { Button, PanelHead } from '../ui/ui'
import { puzzlePgn, sideOf, wanted, type Puzzle } from './attempt'
import { dayKey, dueNow, getProgress, record, recordDaily, remember, reviewed, update, useProgress } from './progress'
import { puzzles } from './source'
import { themeNames, THEMES } from './themes'
import { usePuzzle } from './usePuzzle'

type Mode = 'rated' | 'daily' | 'again' | 'practise' | 'theme'

const TITLES: Record<Mode, string> = {
  rated: 'Rated puzzles', daily: "Today's puzzle", again: 'Second chances', practise: 'Second chances', theme: '',
}

export function Trainer({ mode, theme }: { mode: Mode; theme?: string }) {
  const progress = useProgress()
  const [today] = useState(() => dayKey(Date.now()))
  /** Puzzles missed before, fixed when the screen opens so the list does not shift underfoot. */
  const [list] = useState(() => (mode === 'again' ? dueNow(getProgress(), Date.now()) : mode === 'practise' ? getProgress().again : []).map((a) => a.puzzle))
  const [n, setN] = useState(0)
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'empty'>('loading')
  const [round, setRound] = useState(0)
  /** What the first try was worth. Later tries are only practice. */
  const [result, setResult] = useState<{ ok: boolean; gain: number } | null>(null)
  const [hint, setHint] = useState(0)
  const booked = useRef(false)
  const nextButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let off = false
    setState('loading')
    setPuzzle(null)
    const find = async (): Promise<Puzzle | null> => {
      if (mode === 'again' || mode === 'practise') return list[n] ?? null
      if (mode === 'daily') return puzzles.daily(today)
      const { rating, seen } = getProgress()
      // Slightly below your rating, so that a bit more than half of them work out.
      const target = Math.min(2900, Math.max(450, rating.rating - 60 + (Math.random() - 0.5) * 160))
      return puzzles.pick({ rating: target, theme, avoid: new Set(seen) })
    }
    find().then(
      (p) => {
        if (off) return
        booked.current = false
        setResult(null)
        setHint(0)
        setPuzzle(p)
        setState(p ? 'ready' : 'empty')
      },
      () => !off && setState('failed'),
    )
    return () => {
      off = true
    }
  }, [mode, theme, n, round, list, today])

  const book = useCallback(
    (ok: boolean) => {
      if (booked.current || !puzzle) return
      booked.current = true
      const now = Date.now()
      const before = getProgress().rating.rating
      update((p) => {
        let next = record(p, puzzle, ok, mode === 'rated')
        if (mode === 'daily') next = recordDaily(next, today, ok)
        if (mode === 'again' || mode === 'practise') return reviewed(next, puzzle.id, ok, now)
        return ok ? next : remember(next, puzzle, now)
      })
      if (ok) bookDeed('puzzles')
      setResult({ ok, gain: Math.round(getProgress().rating.rating) - Math.round(before) })
    },
    [puzzle, mode, today],
  )

  const run = usePuzzle(puzzle, { miss: () => book(false), solve: () => book(true) })
  const { attempt } = run
  const solved = !!attempt?.solved
  useEffect(() => {
    // Enter goes on to the next puzzle straight away.
    if (solved) nextButton.current?.focus({ preventScroll: true })
  }, [solved])

  const move = attempt && wanted(attempt)
  const side = puzzle ? sideOf(puzzle) : 'w'
  const title = theme ? THEMES[theme].name : TITLES[mode]
  const dailyDone = mode === 'daily' && progress.daily[today]
  const queue = mode === 'again' || mode === 'practise'

  const next = () => (mode === 'daily' ? go('puzzles', 'rated') : setN(n + 1))
  const askHint = () => {
    // Help on the first try counts as a miss, or hints would be free rating points.
    book(false)
    setHint(hint + 1)
  }
  const lookCloser = () => {
    const pgn = puzzlePgn(puzzle!)
    openReplay(importPgn(pgn), pgn, side)
    go('review')
  }

  return (
    <Layout
        head={
          <PanelHead back="All puzzles" onBack={() => go('puzzles')} title={title}>
            {queue && !!list.length && (
              <span className="shrink-0 text-sm text-muted tabular-nums">
                {Math.min(n + 1, list.length)} of {list.length}
              </span>
            )}
            {mode === 'rated' && (
              <span className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
                <span className="sr-only">Your puzzle rating</span>
                <b className="text-2xl text-gold" data-testid="puzzle-rating">
                  {Math.round(progress.rating.rating)}
                </b>
                {result && (
                  <span className={result.gain >= 0 ? 'font-semibold' : 'font-semibold text-danger'} data-testid="gain">
                    {result.gain >= 0 ? `+${result.gain}` : result.gain}
                  </span>
                )}
              </span>
            )}
          </PanelHead>
        }
      roomy
      board={
        run.view ? (
          <Board
            key={puzzle?.id}
            fen={run.view.fen}
            orientation={side}
            lastMove={run.view.lastMove}
            controls={run.yourTurn ? [side] : undefined}
            onMove={run.play}
            askPromotion
            guide={
              run.yourTurn && move && hint
                ? hint > 1
                  ? { arrow: { from: move.slice(0, 2) as Square, to: move.slice(2, 4) as Square }, tone: 'third' }
                  : { piece: move.slice(0, 2) as Square, tone: 'third' }
                : null
            }
            badge={
              run.wrong
                ? { square: run.view.lastMove!.to, sign: '✕', colour: '#ff6b5e' }
                : solved && !run.revealing && run.view.lastMove
                  ? { square: run.view.lastMove.to, sign: '✓', colour: '#8ccf52' }
                  : null
            }
          />
        ) : (
          <EmptyBoard />
        )
      }
      panel={
        <div className="flex flex-1 flex-col gap-3 p-3 wide:p-4" data-testid="trainer">

          <div aria-live="polite" className="min-h-12 leading-snug">
            {state === 'loading' && <p className="text-muted">Fetching a puzzle…</p>}
            {state === 'failed' && <p role="alert">The puzzles could not be loaded. Check your connection.</p>}
            {state === 'empty' && (
              <p>
                {queue
                  ? n
                    ? 'That was the last one. Well done.'
                    : 'Nothing is waiting for you right now.'
                  : theme
                    ? 'You have seen every puzzle with this theme.'
                    : 'You have seen every puzzle. All of them!'}
              </p>
            )}
            {state === 'ready' &&
              puzzle &&
              (solved ? (
                <Say
                  tone={run.revealing ? 'plain' : 'good'}
                  side={side}
                  title={
                    <>
                      {run.revealing ? 'That was the solution.' : result?.ok ? 'Solved!' : 'Got there in the end.'}
                      {result?.ok && progress.streak > 1 && <span className="ml-2 text-gold">{progress.streak} in a row</span>}
                    </>
                  }
                >
                  <p>
                    Rated {puzzle.rating}. {themeNames(puzzle.themes).join(', ')}.
                  </p>
                  {result && !result.ok && mode !== 'daily' && <p>This one will come back tomorrow.</p>}
                </Say>
              ) : run.revealing ? (
                <Say side={side} title="Watch closely…" />
              ) : run.wrong ? (
                <Say tone="bad" title="That is not it." />
              ) : result && !result.ok ? (
                <Say side={side} title={hint > 1 ? 'Play the move shown by the arrow.' : hint ? 'Move the marked piece.' : 'Not quite. Try something else.'} />
              ) : dailyDone ? (
                <Say side={side} title={`You have already ${dailyDone === 'solved' ? 'solved' : 'tried'} today's puzzle.`}>
                  This time is just for fun.
                </Say>
              ) : (
                <Say side={side} title={(attempt?.played ?? 0) > 1 ? 'Yes! Keep going.' : `Find the best move for ${colorName(side)}.`}>
                  {mode === 'rated' && !result ? 'A hint or the solution counts as a miss.' : theme ? `${THEMES[theme].about} Practice does not change your rating.` : null}
                </Say>
              ))}
          </div>

          <div className="mt-auto flex flex-col gap-2 pb-1 wide:mt-0 wide:pb-0">
          {state === 'failed' ? (
            <Button look="gold" onClick={() => setRound(round + 1)}>
              <RotateCw size={18} /> Try again
            </Button>
          ) : state === 'empty' ? (
            <Button look="gold" onClick={() => go('puzzles')}>
              All puzzles
            </Button>
          ) : solved ? (
            <>
              <Button ref={nextButton} look="gold" className="min-h-13 text-lg" onClick={next}>
                {mode === 'daily' ? 'On to rated puzzles' : 'Next puzzle'} <ArrowRight size={20} />
              </Button>
              <Button onClick={lookCloser}>
                <Microscope size={18} /> Look closer in the review
              </Button>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Button disabled={!run.yourTurn || hint > 1} onClick={askHint}>
                  <Lightbulb size={18} /> {hint ? 'Show the move' : 'Hint'}
                </Button>
                <Button disabled={!attempt || run.revealing} onClick={() => (book(false), run.reveal())}>
                  <Eye size={18} /> Solution
                </Button>
              </div>
            </>
          )}
          </div>
        </div>
      }
    />
  )
}
