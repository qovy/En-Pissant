import { Chess } from 'chess.js'
import { ArrowRight, Eye, Lightbulb, LoaderCircle, RotateCcw } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Board } from '../board/Board'
import { playUci } from '../coach/exchange'
import type { ImportedGame } from '../core/pgn'
import { colorName, type Color, type MoveInput, type Square } from '../core/types'
import type { Line } from '../engine/engine'
import { Layout } from '../game/Layout'
import { playSound } from '../sound/sound'
import { Button } from '../ui/ui'
import { numbered, trouble, whyBest } from './comment'
import { GRADE_INFO } from './grade'
import { judgeAttempt } from './retry'
import type { Review } from './review'

type Step =
  | { kind: 'try'; text?: string }
  | { kind: 'checking'; uci: string }
  | { kind: 'solved'; uci: string; text: string; shown?: boolean }
type Outcome = 'found' | 'helped' | 'shown'

/** Puts you back in front of each mistake, to find something better. */
export function RetryMistakes(props: {
  review: Review
  game: ImportedGame
  side: Color
  ask: (startFen: string, moves: string[]) => Promise<{ lines: Line[] }>
  onClose: () => void
}) {
  const { review, game, side, ask, onClose } = props
  const [list, setList] = useState(() => review.mistakes(side))
  const [n, setN] = useState(0)
  const [step, setStep] = useState<Step>({ kind: 'try' })
  const [hint, setHint] = useState(0)
  const [results, setResults] = useState<Outcome[]>([])
  const asked = useRef(0)

  const i = list[n]
  const done = i === undefined
  const last = done ? list.at(-1)! : i
  const fen = review.fens[last]
  const uci = review.ucis[last]
  const before = review.evals[last]!
  const graded = review.graded[last]!
  const best = before.lines[0]
  const taken = useMemo(() => {
    if (!last) return null
    const chess = new Chess(review.fens[last - 1])
    const m = playUci(chess, review.ucis[last - 1])
    return m.captured ? { square: m.to, type: m.captured } : null
  }, [review, last])
  const sanOf = (move: string) => playUci(new Chess(fen), move).san

  const finish = (how: Outcome) => setResults((r) => [...r, how])

  const attempt = async (m: MoveInput) => {
    const move = m.from + m.to + (m.promotion ?? '')
    if (move === uci) {
      playSound('refuse')
      return setStep({ kind: 'try', text: `${sanOf(move)} is what was played in the game. Look for something else.` })
    }
    setStep({ kind: 'checking', uci: move })
    const id = ++asked.current
    try {
      const { verdict, after } = await judgeAttempt({
        startFen: game.startFen, moves: review.ucis.slice(0, last), uci: move, before, gameLoss: graded.loss, ask,
      })
      if (id !== asked.current) return
      const san = sanOf(move)
      if (verdict === 'best' || verdict === 'right') {
        playSound('move')
        finish(hint ? 'helped' : 'found')
        const why = verdict === 'best' ? whyBest(fen, before, taken) : null
        setStep({
          kind: 'solved', uci: move,
          text: verdict === 'best' ? `${san} is the best move. ${why ?? ''}`.trim() : `${san} works too. Stockfish likes ${sanOf(best.move)} a little more.`,
        })
      } else {
        playSound('refuse')
        const why = trouble({ fen, uci: move, before, after, graded, taken })
        setStep({
          kind: 'try',
          text: verdict === 'close' ? `${san} is better than the move from the game, but there is something stronger.` : `Not ${san}. ${why}`,
        })
      }
    } catch {
      if (id === asked.current) setStep({ kind: 'try', text: 'The chess engine could not check that move. Please try it again.' })
    }
  }

  const show = () => {
    asked.current++
    finish('shown')
    setStep({ kind: 'solved', shown: true, uci: best.move, text: `The best move was ${sanOf(best.move)}. ${whyBest(fen, before, taken) ?? ''}`.trim() })
  }
  const next = () => {
    setN(n + 1)
    setHint(0)
    setStep({ kind: 'try' })
  }
  const restart = (again: number[]) => {
    setList(again)
    setN(0)
    setResults([])
    setHint(0)
    setStep({ kind: 'try' })
  }

  const moved = !done && step.kind !== 'try' ? step.uci : null
  const shownFen = useMemo(() => {
    if (!moved) return fen
    const chess = new Chess(fen)
    playUci(chess, moved)
    return chess.fen()
  }, [fen, moved])
  const lastUci = moved ?? (last ? review.ucis[last - 1] : null)
  const missed = list.filter((_, k) => results[k] && results[k] !== 'found')
  const found = results.filter((r) => r === 'found').length

  return (
    <Layout
      roomy
      board={
        <Board
          key={`${n}-${list.length}`}
          fen={shownFen}
          orientation={side}
          lastMove={lastUci ? { from: lastUci.slice(0, 2) as Square, to: lastUci.slice(2, 4) as Square } : null}
          controls={!done && step.kind === 'try' ? [side] : undefined}
          onMove={(m) => void attempt(m)}
          guide={!done && step.kind === 'try' && hint ? { piece: best.move.slice(0, 2) as Square, tone: 'third' } : null}
        />
      }
      panel={
        <div className="flex flex-col gap-3 p-3 wide:p-4" data-testid="retry">
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="font-display text-xl font-semibold">Retry your mistakes</h1>
            {!done && (
              <span className="shrink-0 text-sm text-muted tabular-nums">
                {n + 1} of {list.length}
              </span>
            )}
          </div>
          {done ? (
            <>
              <p className="text-lg" data-testid="retry-result">
                You found <b className="text-gold">{found}</b> of {list.length} without help.
              </p>
              {!missed.length && <p className="text-muted">Every one of them. Well played.</p>}
              {!!missed.length && (
                <Button look="gold" onClick={() => restart(missed)}>
                  <RotateCcw size={18} /> {missed.length === 1 ? 'Try the other one again' : `Try the other ${missed.length} again`}
                </Button>
              )}
              <Button onClick={onClose}>Back to the review</Button>
            </>
          ) : (
            <>
              <div aria-live="polite" className="min-h-16 leading-snug">
                {step.kind === 'solved' ? (
                  <p>
                    <b className={step.shown ? '' : 'text-gold'}>{step.shown ? 'Answer: ' : 'Yes! '}</b>
                    {step.text}
                  </p>
                ) : step.kind === 'checking' ? (
                  <p className="flex items-center gap-2 text-muted">
                    <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" /> Checking your move…
                  </p>
                ) : (
                  <p>
                    {step.text ??
                      `In the game, ${numbered(fen, sanOf(uci))} was ${GRADE_INFO[graded.grade].name}. Find a better move for ${colorName(side)}.`}
                  </p>
                )}
              </div>
              {step.kind === 'solved' ? (
                <Button look="gold" onClick={next}>
                  {n + 1 < list.length ? 'Next' : 'See how you did'} <ArrowRight size={18} />
                </Button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button disabled={hint > 0 || step.kind === 'checking'} onClick={() => setHint(1)}>
                    <Lightbulb size={18} /> {hint ? 'Use this piece' : 'Hint'}
                  </Button>
                  <Button disabled={step.kind === 'checking'} onClick={show}>
                    <Eye size={18} /> Show me
                  </Button>
                </div>
              )}
              <Button className="bg-transparent text-muted" onClick={onClose}>
                Back to the review
              </Button>
            </>
          )}
        </div>
      }
    />
  )
}
