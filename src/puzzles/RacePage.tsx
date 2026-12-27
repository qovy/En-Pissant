import { book as bookDeed } from '../career/career'
import { CircleX, Heart, Infinity, Swords, Timer, TrendingUp, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Board, EmptyBoard } from '../board/Board'
import { Avatar } from '../bots/Avatar'
import type { Bot } from '../bots/types'
import { formatClock } from '../core/clock'
import { colorName } from '../core/types'
import { Engine } from '../engine/engine'
import { workerPort } from '../engine/port'
import { Layout } from '../game/Layout'
import { go } from '../router'
import { playSound } from '../sound/sound'
import { Art, type ArtName } from '../ui/Art'
import { Say } from '../ui/Say'
import { Button, PanelHead } from '../ui/ui'
import { sideOf, type Puzzle } from './attempt'
import { getProgress, record, remember, update, useProgress, type RaceKind } from './progress'
import { botSolves, botTime, ladder, LIVES, PENALTY, Racer } from './race'
import { puzzles } from './source'
import { usePuzzle } from './usePuzzle'

type Kind = RaceKind | 'battle'
const MINUTES: Partial<Record<Kind, number>> = { 'rush-3': 3, 'rush-5': 5, battle: 3 }
const TITLE: Record<Kind, string> = { 'rush-3': '3-minute rush', 'rush-5': '5-minute rush', survival: 'Survival', battle: 'Puzzle battle' }

const PICTURE: Record<Kind, ArtName> = { 'rush-3': 'rush3', 'rush-5': 'rush5', survival: 'survival', battle: 'battle' }

export function RacePage({ kind, bot }: { kind: Kind; bot?: Bot }) {
  const [round, setRound] = useState(0)
  const [started, setStarted] = useState(false)
  const progress = useProgress()
  const best = kind === 'battle' ? null : progress.best[kind]
  if (started) return <Race key={round} kind={kind} bot={bot} onAgain={() => setRound(round + 1)} />
  const seconds = PENALTY / 1000
  return (
    <main data-focus className="mx-auto flex min-h-full w-full max-w-lg flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] wide:min-h-0 wide:pt-4">
      <PanelHead back="Back to puzzles" onBack={() => go('puzzles')} title={TITLE[kind]} />
      <div className="flex flex-1 flex-col justify-center gap-7 py-6 short:flex-row short:items-center short:gap-6 short:py-2">
        <div className="text-center">
          {bot ? <Avatar spec={bot.avatar} className="mx-auto w-32 short:w-20" /> : <Art name={PICTURE[kind]} className="mx-auto size-28 short:size-16" />}
          {bot ? (
            <>
              <p className="mt-3 font-display text-2xl leading-tight">{bot.name}</p>
              <p className="font-semibold text-gold tabular-nums">{bot.elo}</p>
            </>
          ) : best ? (
            <p className="mt-3 text-muted">
              Your best is <b className="text-ink tabular-nums">{best}</b>
            </p>
          ) : (
            <p className="mt-3 text-muted">Your first run sets the score to beat.</p>
          )}
        </div>
        <ul className="divide-y divide-line/60 rounded-2xl bg-panel px-4">
          {kind === 'survival' ? (
            <>
              <Rule Icon={Infinity}>No clock. Take all the time you need.</Rule>
              <Rule Icon={Heart}>The third miss ends the run.</Rule>
            </>
          ) : (
            <>
              <Rule Icon={Timer}>Solve as many as you can in {MINUTES[kind]} minutes.</Rule>
              <Rule Icon={CircleX}>Every miss costs {seconds} seconds.</Rule>
            </>
          )}
          {bot && <Rule Icon={Swords}>{bot.name} gets the same puzzles and rules, and really has to find the moves.</Rule>}
          <Rule Icon={TrendingUp}>They start easy and keep getting harder.</Rule>
        </ul>
      </div>
      <Button look="gold" className="min-h-14 w-full text-lg" onClick={() => setStarted(true)}>
        Start
      </Button>
    </main>
  )
}

const Rule = ({ Icon, children }: { Icon: LucideIcon; children: ReactNode }) => (
  <li className="flex min-h-14 items-center gap-3.5 py-2.5 leading-snug">
    <Icon size={21} className="shrink-0 text-muted" /> <span>{children}</span>
  </li>
)

function Race({ kind, bot, onAgain }: { kind: Kind; bot?: Bot; onAgain: () => void }) {
  const [previous] = useState(() => (kind === 'battle' ? 0 : getProgress().best[kind]))
  const [me, setMe] = useState<Racer | null>(null)
  const [foe, setFoe] = useState<Racer | null>(null)
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)
  const [trouble, setTrouble] = useState<'puzzles' | 'bot' | null>(null)
  const [, tick] = useState(0)
  const booked = useRef(false)
  const moving = useRef(false)
  const [quit, setQuit] = useState(false)

  /** Both sides climb the same ladder, so both get the same puzzle for the same step. */
  const steps = useRef<Promise<Puzzle | null>[]>([])
  const step = useCallback((n: number): Promise<Puzzle | null> => {
    const list = steps.current
    while (list.length <= n) {
      const k = list.length
      const before = k ? list[k - 1] : Promise.resolve(null)
      list.push(
        before.then(async () => {
          const used = new Set((await Promise.all(list.slice(0, k))).flatMap((p) => (p ? [p.id] : [])))
          return puzzles.pick({ rating: ladder(k), avoid: new Set([...getProgress().seen, ...used]) })
        }),
      )
    }
    return list[n]
  }, [])

  useEffect(() => {
    let off = false
    // The clock starts when the first puzzle is there, not while it is on its way.
    Promise.all([step(0), step(1)]).then(
      ([p]) => {
        if (off) return
        const now = Date.now()
        const ms = MINUTES[kind] ? MINUTES[kind]! * 60_000 : null
        const lives = kind === 'survival' ? LIVES : null
        setMe(new Racer(ms, lives, now))
        if (bot) setFoe(new Racer(ms, lives, now))
        setPuzzle(p)
      },
      () => !off && setTrouble('puzzles'),
    )
    return () => {
      off = true
    }
  }, [kind, bot, step])

  // The bot works through its puzzles at its own pace.
  useEffect(() => {
    if (!foe || !bot) return
    let off = false
    const engine = new Engine(workerPort())
    const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))
    void (async () => {
      try {
        for (let n = 0; !off && !foe.over(Date.now()); n++) {
          const p = await step(n)
          if (!p) return
          const [ok] = await Promise.all([botSolves(engine, bot, p), sleep(botTime(bot.elo, p, Math.random))])
          if (off) return
          foe.book(p, ok, Date.now())
          tick((x) => x + 1)
        }
      } catch {
        if (!off) setTrouble('bot')
      }
    })()
    return () => {
      off = true
      engine.dispose()
    }
  }, [foe, bot, step])

  const now = Date.now()
  const over = quit || (!!me && me.over(now))
  const allOver = quit || (over && (!foe || foe.over(now)))
  useEffect(() => {
    if (!me || allOver) return
    const t = setInterval(() => tick((x) => x + 1), 100)
    return () => clearInterval(t)
  }, [me, allOver])

  const advance = async (ok: boolean) => {
    // One answer per puzzle, however slowly the next one arrives.
    if (!me || !puzzle || moving.current || me.over(Date.now())) return
    moving.current = true
    me.book(puzzle, ok, Date.now())
    update((p) => {
      const next = record(p, puzzle, ok, false)
      return ok ? next : remember(next, puzzle, Date.now())
    })
    if (ok) bookDeed('puzzles')
    tick((x) => x + 1)
    const n = me.answered
    void step(n + 1).catch(() => {})
    // Long enough to see what happened.
    await new Promise((done) => setTimeout(done, ok ? 220 : 500))
    try {
      setPuzzle(await step(n))
    } catch {
      setTrouble('puzzles')
    }
    moving.current = false
  }
  const run = usePuzzle(puzzle, { miss: () => void advance(false), solve: () => void advance(true) }, true)

  useEffect(() => {
    if (!allOver || !me || booked.current || trouble) return
    booked.current = true
    playSound('end')
    update((p) => {
      if (kind !== 'battle') return { ...p, best: { ...p.best, [kind]: Math.max(p.best[kind], me.score) } }
      const how = quit ? 'lost' : me.score > foe!.score ? 'won' : me.score < foe!.score ? 'lost' : 'drawn'
      return { ...p, battles: { ...p.battles, [how]: p.battles[how] + 1 } }
    })
  }, [allOver, me, foe, kind, trouble, quit])

  const [side, setSide] = useState<'w' | 'b'>('w')
  const want = puzzle && sideOf(puzzle)
  if (want && !over && want !== side) setSide(want)

  const score = (r: Racer, name: string, id: string) => {
    const left = r.left(now)
    const lives = r.livesLeft()
    return (
      <div className="flex h-13 items-center gap-3 px-2 wide:px-0" data-testid={id}>
        {r === foe && bot && <Avatar spec={bot.avatar} close className="w-11 shrink-0" />}
        <span className="min-w-0 flex-1 truncate font-semibold">{name}</span>
        <span className="text-3xl leading-none font-extrabold text-gold tabular-nums" aria-label={`${r.score} solved`}>
          {r.score}
        </span>
        {left !== null && (
          <span
            role="timer"
            aria-label={`Time left for ${name}`}
            className={`min-w-24 rounded-lg px-3 py-1 text-right text-2xl leading-8 font-extrabold tabular-nums ${left < 20_000 ? 'bg-danger text-ground' : 'bg-raised'}`}
          >
            {formatClock(left)}
          </span>
        )}
        {lives !== null && (
          <span role="img" aria-label={`${lives} of ${LIVES} lives left`} className="flex gap-1 text-danger">
            {Array.from({ length: LIVES }, (_, i) => (
              <Heart key={i} size={24} fill={i < lives ? 'currentColor' : 'none'} className={i < lives ? '' : 'opacity-40'} />
            ))}
          </span>
        )}
      </div>
    )
  }

  const verdict = () => {
    if (!me) return ''
    if (quit && foe) return `You gave up, so ${bot!.name} wins this one.`
    if (foe) return me.score > foe.score ? `You beat ${bot!.name}!` : me.score < foe.score ? `${bot!.name} wins this one.` : 'A draw!'
    return me.score > previous ? 'A new best!' : `Your best is ${previous}.`
  }

  return (
    <Layout
      head={<PanelHead back="Back to puzzles" onBack={() => go('puzzles')} title={TITLE[kind]} />}
      roomy
      board={
        run.view ? (
          <Board
            key={puzzle?.id}
            fen={run.view.fen}
            orientation={side}
            lastMove={run.view.lastMove}
            controls={run.yourTurn && !over ? [side] : undefined}
            onMove={run.play}
            askPromotion
            badge={
              run.wrong
                ? { square: run.view.lastMove!.to, sign: '✕', colour: '#e8435f' }
                : run.attempt?.solved
                  ? { square: run.attempt.lastMove!.to, sign: '✓', colour: '#8fcf4f' }
                  : null
            }
          />
        ) : (
          <EmptyBoard />
        )
      }
      top={foe && <div className="short:hidden">{score(foe, bot!.name, 'race-bot')}</div>}
      bottom={me ? score(me, 'You', 'race-you') : undefined}
      panel={
        <div className="flex flex-1 flex-col gap-3 p-3 wide:p-4">
          {/* On a phone held sideways there is only room for one row next to the board. */}
          {foe && <div className="hidden short:block">{score(foe, bot!.name, 'race-bot-side')}</div>}
          {trouble ? (
            <>
              <p role="alert">
                {trouble === 'bot' ? `${bot!.name} could not load the chess engine, so this battle does not count.` : 'The puzzles could not be loaded. Check your connection.'}
              </p>
              <Button look="gold" onClick={onAgain}>
                Try again
              </Button>
            </>
          ) : allOver ? (
            <div data-testid="race-result" className="rounded-2xl bg-main p-4 text-on-main">
              <p className="font-display text-3xl leading-tight font-semibold">
                {foe ? `${me!.score} : ${foe.score}` : `${me!.score} solved`}
              </p>
              <p className="font-medium">{verdict()}</p>
              {!!me!.misses.length && (
                <p className="mt-1 text-sm">
                  {me!.misses.length === 1 ? 'The one you missed comes' : `The ${me!.misses.length} you missed come`} back tomorrow under Second chances.
                </p>
              )}
            </div>
          ) : over ? (
            <Say title={`Time! ${bot!.name} is still going…`} />
          ) : (
            <Say side={puzzle ? side : undefined} title={puzzle ? `${colorName(side)} to move.` : 'Fetching puzzles…'} />
          )}
          <div className="mt-auto flex flex-col gap-2 pb-1 wide:mt-0 wide:pb-0">
          {allOver && !trouble && (
            <Button look="gold" className="min-h-13 text-lg" onClick={onAgain}>
              Go again
            </Button>
          )}
          <Button onClick={() => (allOver || trouble || !me ? go('puzzles') : setQuit(true))}>
            {allOver || trouble || !me ? 'All puzzles' : foe ? 'Give up' : 'End this run'}
          </Button>
          </div>
        </div>
      }
    />
  )
}
