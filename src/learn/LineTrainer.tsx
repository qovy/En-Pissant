import { book as bookDeed } from '../career/career'
import { ArrowRight, Eye, RotateCcw } from 'lucide-react'
import { Chess } from 'chess.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Board, EmptyBoard } from '../board/Board'
import type { MoveInput, Square } from '../core/types'
import { Layout } from '../game/Layout'
import { go } from '../router'
import { playSound } from '../sound/sound'
import { Button, PanelHead } from '../ui/ui'
import { ownLine } from './CoursesPage'
import { courseOf, LINES, type Line } from './courses'
import { bookLine, dueLines, getLearnt, updateLearnt, useLearnt } from './progress'
import { Rich } from './Rich'

const findLine = (id: string): Line | undefined => {
  const own = getLearnt().own.find((o) => o.id === id)
  return own ? ownLine(own) : LINES.find((l) => l.id === id)
}

/** One line, or everything that is due today when no line is given. */
export function LineTrainer({ id }: { id?: string }) {
  const [queue] = useState(() => (id ? [id] : dueLines(getLearnt(), Date.now())).flatMap((x) => findLine(x) ?? []))
  const [n, setN] = useState(0)
  const [round, setRound] = useState(0)
  const line = queue[n]
  const home = () => {
    const course = id && courseOf(id)
    go('learn', course ? `opening-${course.id}` : 'courses')
  }
  if (!line)
    return (
      <Layout
        head={<PanelHead back="All openings" onBack={home} title="Repeat" />}
        roomy
        board={<EmptyBoard />}
        panel={
          <div className="flex flex-1 flex-col gap-3 p-3 wide:p-4">
            <p className="text-lg font-semibold">{id ? 'This line is not here any more.' : n ? 'That was the last one. Well done!' : 'Nothing is waiting for you today.'}</p>
            <Button look="gold" onClick={() => go('learn', 'courses')}>
              All openings
            </Button>
          </div>
        }
      />
    )
  return (
    <Drilling
      key={`${line.id} ${round}`}
      line={line}
      counter={id ? null : `${n + 1} of ${queue.length}`}
      onBack={home}
      onAgain={() => setRound(round + 1)}
      onNext={id ? null : () => setN(n + 1)}
    />
  )
}

function Drilling(props: { line: Line; counter: string | null; onBack: () => void; onAgain: () => void; onNext: (() => void) | null }) {
  const { line, counter, onBack, onAgain, onNext } = props
  const learnt = useLearnt()
  /** First you are led through it, then you do it alone. */
  const [led, setLed] = useState(() => !getLearnt().lines[line.id])
  const [at, setAt] = useState(0)
  const [misses, setMisses] = useState(0)
  /** Wrong tries at this one move. */
  const [tries, setTries] = useState(0)
  /** Whether this move already counted as a mistake. */
  const [slip, setSlip] = useState(false)
  const [wrong, setWrong] = useState<{ fen: string; to: Square; from: Square } | null>(null)
  const [said, setSaid] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const goldButton = useRef<HTMLButtonElement>(null)

  const track = useMemo(() => {
    const chess = new Chess()
    return line.plies.map((p) => ({ ...p, before: chess.fen(), move: chess.move(p.san), after: chess.fen() }))
  }, [line])
  const course = courseOf(line.id)
  /** What the other lines of this opening play here. */
  const elsewhere = (san: string) =>
    course?.lines.some((l) => l !== line && l.plies[at]?.san === san && l.plies.slice(0, at).every((p, i) => p.san === line.plies[i].san))

  const now = track[at]
  const last = track[at - 1]
  const mine = !!now && now.move.color === line.side
  const over = at === track.length

  useEffect(() => {
    if (over || mine || wrong) return
    const t = setTimeout(() => {
      playSound(now.move.captured ? 'capture' : 'move')
      setAt(at + 1)
    }, 500)
    return () => clearTimeout(t)
  }, [at, over, mine, wrong, now])

  useEffect(() => {
    if (!wrong) return
    const t = setTimeout(() => setWrong(null), 800)
    return () => clearTimeout(t)
  }, [wrong])

  useEffect(() => {
    if (over) goldButton.current?.focus({ preventScroll: true })
  }, [over])

  /** Several tries at one move are still one mistake. */
  const miss = () => {
    if (led || slip) return
    setSlip(true)
    setMisses(misses + 1)
  }
  const play = (m: MoveInput) => {
    const chess = new Chess(now.before)
    const { san } = chess.move(m)
    if (san !== now.san) {
      playSound('refuse')
      setWrong({ fen: chess.fen(), from: m.from, to: m.to })
      const sibling = elsewhere(san)
      setSaid(sibling ? 'That belongs to another line of this opening. Here we go a different way.' : 'That is not the move of this line.')
      setTries(tries + 1)
      // A good move from another line is no mistake.
      if (!sibling) miss()
      return
    }
    playSound(now.move.captured ? 'capture' : 'move')
    setSaid(null)
    setTries(0)
    setSlip(false)
    setAt(at + 1)
    if (at + 1 < track.length || led) return
    playSound('solved')
    setDone(true)
    updateLearnt((p) => bookLine(p, line.id, !misses, Date.now()))
    if (!misses) bookDeed('learn')
  }
  const alone = () => {
    setLed(false)
    setAt(0)
    setTries(0)
    setSlip(false)
    setSaid(null)
  }
  const giveUp = () => {
    miss()
    setTries(2)
  }

  const arrow = mine && !wrong && (led || tries > 1) ? { arrow: { from: now.move.from, to: now.move.to }, tone: 'third' as const } : null
  const card = learnt.lines[line.id]
  const days = card && Math.max(1, Math.round((card.due - Date.now()) / 86_400_000))
  const yours = track.filter((t) => t.move.color === line.side).length
  const sofar = track.slice(0, at).filter((t) => t.move.color === line.side).length
  const following = course?.lines[course.lines.findIndex((l) => l.id === line.id) + 1]

  return (
    <Layout
        head={
          <PanelHead back="Back to the opening" onBack={onBack} title={course ? `${course.title}: ${line.title}` : line.title}>
            {counter && <span className="shrink-0 text-sm text-muted tabular-nums">{counter}</span>}
          </PanelHead>
        }
      roomy
      board={
        <Board
          fen={wrong?.fen ?? (at ? last.after : track[0].before)}
          orientation={line.side}
          lastMove={wrong ?? last?.move ?? null}
          controls={mine && !wrong ? [line.side] : undefined}
          onMove={play}
          guide={arrow}
          badge={wrong ? { square: wrong.to, sign: '✕', colour: '#e8435f' } : null}
        />
      }
      panel={
        <div className="flex flex-1 flex-col gap-3 p-3 wide:p-4" data-testid="line">
          <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-raised">
            <div className="h-full rounded-full bg-gold transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(sofar / yours) * 100}%` }} />
          </div>

          <div aria-live="polite" className="min-h-24 space-y-2 leading-relaxed" data-testid="say">
            {done ? (
              <>
                <p className="text-lg font-semibold">{misses ? `${misses === 1 ? 'One slip' : `${misses} slips`}. This line comes back tomorrow.` : 'By heart, without a mistake!'}</p>
                {!misses && <p className="text-muted">It comes back {days === 1 ? 'tomorrow' : `in ${days} days`}.</p>}
              </>
            ) : over ? (
              <p className="text-lg font-semibold">That is the whole line. Now play it on your own.</p>
            ) : (
              <>
                {last?.note && !(led && last.move.color === line.side) && (
                  <p>
                    <b>{last.san}</b>: <Rich text={last.note} />
                  </p>
                )}
                {said ? (
                  <p className="font-semibold">{said}</p>
                ) : !mine ? null : led ? (
                  <p>
                    Play <b className="text-gold">{now.san}</b>.{now.note && <> {now.note}</>}
                  </p>
                ) : tries > 1 ? (
                  <p className="font-semibold">Play {now.san}.</p>
                ) : (
                  <p className="text-lg font-semibold">Your move. What comes next?</p>
                )}
              </>
            )}
          </div>

          {done ? (
            <>
              {onNext ? (
                <Button ref={goldButton} look="gold" className="min-h-13 text-lg" onClick={onNext}>
                  Next line <ArrowRight size={20} />
                </Button>
              ) : following ? (
                <Button ref={goldButton} look="gold" className="min-h-13 text-lg" onClick={() => go('learn', `line-${following.id}`)}>
                  Next: {following.title} <ArrowRight size={20} />
                </Button>
              ) : (
                <Button ref={goldButton} look="gold" className="min-h-13 text-lg" onClick={onBack}>
                  Back to the opening
                </Button>
              )}
              <Button onClick={onAgain}>
                <RotateCcw size={18} /> Again
              </Button>
            </>
          ) : over ? (
            <>
              <Button ref={goldButton} look="gold" className="min-h-13 text-lg" onClick={alone}>
                From memory <ArrowRight size={20} />
              </Button>
              <Button onClick={onAgain}>
                <RotateCcw size={18} /> Show me again
              </Button>
            </>
          ) : led ? (
            <Button onClick={alone}>I know this one. Test me</Button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button disabled={!mine || tries > 1 || !!wrong} onClick={giveUp}>
                <Eye size={18} /> Show the move
              </Button>
              <Button onClick={() => (setLed(true), setAt(0), setMisses(0), setTries(0), setSlip(false), setSaid(null))}>
                <RotateCcw size={18} /> Learn it again
              </Button>
            </div>
          )}
        </div>
      }
    />
  )
}
