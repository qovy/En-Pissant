import { book as bookDeed } from '../career/career'
import { ArrowRight, Lightbulb, RotateCcw, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Board } from '../board/Board'
import { Engine } from '../engine/engine'
import { workerPort } from '../engine/port'
import type { MoveInput, Square } from '../core/types'
import { Layout } from '../game/Layout'
import { go } from '../router'
import { playSound } from '../sound/sound'
import { MiniBoard } from '../board/MiniBoard'
import { Button, Head, Page, PanelHead } from '../ui/ui'
import { DRILL_GROUPS, DRILLS, HOLD, sideOf, type Drill } from './drills'
import { Drop } from './LessonPage'
import { judge, played, put, putMove, start, takeBack, yourTurn } from './practice'
import { mark, updateLearnt, useLearnt } from './progress'

export function DrillsPage() {
  const { endgames } = useLearnt()
  return (
    <Page title="Endgame practice" size="l" up={{ label: 'Back to Learn', to: () => go('learn') }} lead="Play them out against Stockfish at full strength. If a move lets the goal slip away, you are told at once.">
      {DRILL_GROUPS.map((g) => (
        <section key={g.title}>
          <Head>{g.title}</Head>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {g.drills.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => go('learn', `endgame-${d.id}`)} className="flex h-full w-full items-center gap-3.5 rounded-2xl bg-panel p-2.5 text-left hover:bg-raised">
                  <MiniBoard fen={d.fen} side={sideOf(d)} className="w-24" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 leading-tight font-semibold">
                      {d.title}
                      <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${d.goal === 'win' ? 'bg-gold/18 text-gold' : 'bg-line text-ink'}`}>{d.goal === 'win' ? 'Win' : 'Draw'}</span>
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-muted">{d.about}</span>
                  </span>
                  {endgames[d.id] && (
                    <>
                      <Drop full={endgames[d.id] === 'perfect'} className="h-7 shrink-0" />
                      <span className="sr-only">{endgames[d.id] === 'perfect' ? 'Done without help' : 'Done'}</span>
                    </>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Page>
  )
}

export function DrillPage({ drill }: { drill: Drill }) {
  const [p, setP] = useState(() => start(drill))
  const [thinking, setThinking] = useState(false)
  const [broken, setBroken] = useState(false)
  const [hint, setHint] = useState<{ from: Square; to: Square } | null>(null)
  const [tip, setTip] = useState(false)
  /** Playing on although the goal is gone. */
  const [anyway, setAnyway] = useState(false)
  const engine = useRef<Engine | null>(null)
  /** Counts requests for help, so an answer that comes too late is dropped. */
  const asked = useRef(0)
  const nextButton = useRef<HTMLButtonElement>(null)
  const side = sideOf(drill)
  const mine = yourTurn(p)

  useEffect(
    () => () => {
      asked.current++
      engine.current?.dispose()
      engine.current = null
    },
    [],
  )
  const search = (moves: string[], stale: () => boolean) => {
    engine.current ??= new Engine(workerPort())
    return engine.current.search({ startFen: drill.fen, moves, limit: { depth: 24, moveTimeMs: 500 }, stale })
  }

  // The engine judges your move and answers it.
  const waiting = !p.over && !mine && (!p.slipped || anyway) && !broken
  useEffect(() => {
    if (!waiting) return
    let off = false
    setThinking(true)
    const wait = new Promise((done) => setTimeout(done, 450))
    void Promise.all([search(p.moves, () => off), wait]).then(
      ([r]) => {
        if (off || !r.move) return
        setThinking(false)
        const judged = judge(p, r.score)
        if (judged.slipped && !anyway) {
          playSound('refuse')
          return setP(judged)
        }
        const next = put(p, r.move)
        playSound(next.over ? 'end' : next.last?.captured ? 'capture' : 'move')
        setP(next)
      },
      () => !off && (setThinking(false), setBroken(true)),
    )
    return () => {
      off = true
      setThinking(false)
    }
    // `p` changes with every move.
  }, [p, waiting])

  useEffect(() => {
    if (!p.over?.ok) return
    updateLearnt((l) => ({ ...l, endgames: mark(l.endgames, drill.id, p.helped ? 'done' : 'perfect') }))
    bookDeed('learn')
    nextButton.current?.focus({ preventScroll: true })
  }, [p.over, p.helped, drill.id])

  const move = (m: MoveInput) => {
    const next = putMove(p, m)
    setHint(null)
    playSound(next.over ? 'end' : next.last?.captured ? 'capture' : 'move')
    setP(next)
  }
  const askEngine = () => {
    setP({ ...p, helped: true })
    setThinking(true)
    const ask = ++asked.current
    const old = () => ask !== asked.current
    search(p.moves, old).then(
      (r) => {
        if (old()) return
        setThinking(false)
        if (r.move) setHint({ from: r.move.slice(0, 2) as Square, to: r.move.slice(2, 4) as Square })
      },
      () => !old() && (setThinking(false), setBroken(true)),
    )
  }
  const restart = () => {
    asked.current++
    setThinking(false)
    setP(start(drill))
    setHint(null)
    setAnyway(false)
  }
  const retry = () => {
    engine.current?.dispose()
    engine.current = null
    setBroken(false)
  }
  const back = () => {
    setP(takeBack(p))
    setHint(null)
    setAnyway(false)
  }

  const following = DRILLS[DRILLS.indexOf(drill) + 1]
  const goal = drill.goal === 'win' ? 'Win this.' : `Hold the draw${played(p) ? `: ${played(p)} of ${HOLD} moves` : ''}.`
  const stopped = p.slipped && !anyway

  return (
    <Layout
        head={
          <PanelHead back="All endgames" onBack={() => go('learn', 'drills')} title={drill.title}>
            <span className={`shrink-0 rounded-md px-2 py-1 text-sm font-semibold ${drill.goal === 'win' ? 'bg-gold/18 text-gold' : 'bg-line'}`}>{drill.goal === 'win' ? 'Win' : 'Draw'}</span>
          </PanelHead>
        }
      roomy
      board={
        <Board
          fen={p.fen}
          orientation={side}
          lastMove={p.last}
          controls={mine && !thinking && !broken ? [side] : undefined}
          onMove={move}
          askPromotion
          guide={hint && mine ? { arrow: hint, tone: 'third' } : null}
          badge={stopped && p.last ? { square: p.last.to, sign: '?', colour: '#e8435f' } : null}
        />
      }
      panel={
        <div className="flex flex-1 flex-col gap-3 p-3 wide:p-4" data-testid="drill">
          <p className="leading-relaxed">{drill.about}</p>
          <p aria-live="polite" className="min-h-7 text-lg font-semibold" data-testid="status">
            {broken
              ? 'The engine stopped.'
              : p.over
                ? p.over.text
                : stopped
                  ? drill.goal === 'win'
                    ? 'That lets the win slip away.'
                    : 'That loses. The draw was still there.'
                  : thinking
                    ? hint === null && mine
                      ? 'Looking…'
                      : 'Stockfish is thinking…'
                    : hint
                      ? 'Play the move shown by the arrow.'
                      : anyway
                        ? 'The goal is gone, but anything can happen. Your move.'
                        : goal}
          </p>

          {broken ? (
            <Button look="gold" onClick={retry}>
              <RotateCcw size={18} /> Try again
            </Button>
          ) : p.over ? (
            <>
              {p.over.ok && following && (
                <Button ref={nextButton} look="gold" className="min-h-13 text-lg" onClick={() => go('learn', `endgame-${following.id}`)}>
                  Next: {following.title} <ArrowRight size={20} />
                </Button>
              )}
              <Button look={p.over.ok ? 'plain' : 'gold'} onClick={restart}>
                <RotateCcw size={18} /> {p.over.ok ? 'Do it again' : 'Try again'}
              </Button>
              {!p.over.ok && (
                <Button onClick={back}>
                  <Undo2 size={18} /> Take back the last move
                </Button>
              )}
              {p.over.ok && p.helped && <p className="text-sm text-muted">Do it without help to turn the drop gold.</p>}
            </>
          ) : stopped ? (
            <div className="grid grid-cols-2 gap-2">
              <Button look="gold" onClick={back}>
                <Undo2 size={18} /> Take back
              </Button>
              <Button onClick={() => (setP({ ...p, helped: true }), setAnyway(true))}>Play on</Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Button disabled={!mine || thinking || !!hint} onClick={askEngine}>
                  <Lightbulb size={18} /> Best move
                </Button>
                <Button disabled={!p.moves.length} onClick={restart}>
                  <RotateCcw size={18} /> Start over
                </Button>
              </div>
              {tip ? (
                <p className="rounded-xl bg-raised p-3 leading-relaxed">{drill.tip}</p>
              ) : (
                <button type="button" onClick={() => setTip(true)} className="min-h-11 rounded-xl text-left font-medium text-gold hover:underline">
                  How does it work?
                </button>
              )}
            </>
          )}
        </div>
      }
    />
  )
}
