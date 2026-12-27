import { ArrowRight, Palette, Settings2, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { MiniBoard } from '../board/MiniBoard'
import { Avatar } from '../bots/Avatar'
import { findBot } from '../bots/custom'
import { ROSTER } from '../bots/roster'
import { beaten, nextBot, showRating, useCareer } from '../career/career'
import { Goals } from '../career/Goals'
import { MEDALS } from '../career/medals'
import { useMet, Welcome } from '../career/Welcome'
import { STYLE_INFO } from '../bots/types'
import { importPgn } from '../core/pgn'
import { DEFAULT_POSITION } from 'chess.js'
import { colorName } from '../core/types'
import { useLeaveGame } from '../game/LeaveGame'
import { session, useSession } from '../game/session'
import type { Lesson } from '../learn/types'
import { useLearnt } from '../learn/progress'
import { begin, reply, sideOf, type Attempt } from '../puzzles/attempt'
import { dailyStreak, dayKey, useProgress } from '../puzzles/progress'
import { puzzles } from '../puzzles/source'
import { useDigests } from '../report/digest'
import { dueMistakes, outcomeOf, ownMistakes, report } from '../report/stats'
import { go } from '../router'
import { useGames, type SavedGame } from '../storage/games'
import { Art, type ArtName } from '../ui/Art'
import { Outcome } from '../ui/Outcome'
import { Button } from '../ui/ui'
import { readPrefs, writePrefs } from './newGamePrefs'
import { openReplay } from './replayState'

const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1'
const greeting = (h: number) => (h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening')
const card = 'rounded-2xl bg-panel'
const RESULT = { won: 'Won', drawn: 'Draw', lost: 'Lost' }

export function Home() {
  const met = useMet()
  const games = useGames()
  const digests = useDigests()
  const p = useProgress()
  const learnt = useLearnt()
  const { game, bot: rival } = useSession()
  const [now] = useState(() => Date.now())
  const [daily, setDaily] = useState<Attempt | null>(null)
  // The lessons are only read here for their names, so they never hold up the page.
  const [lessons, setLessons] = useState<Lesson[]>([])
  useEffect(() => {
    let off = false
    import('../learn/lessons').then((m) => !off && setLessons(m.LESSONS), () => {})
    return () => {
      off = true
    }
  }, [])
  const [leave, leaveDialog] = useLeaveGame('A new game will replace it.')
  useEffect(() => {
    let off = false
    puzzles.daily(dayKey(now)).then((d) => !off && setDaily(reply(begin(d))), () => {})
    return () => {
      off = true
    }
  }, [now])

  const c = useCareer()
  // Before anything is known about you, whoever was picked last.
  const known = c.level || c.history.length || beaten(c)
  const bot = (known ? null : findBot(readPrefs().botId)) ?? nextBot(c)
  const { accuracy } = useMemo(() => report(games, digests, null), [games, digests])
  const slips = dueMistakes(ownMistakes(games, digests), now).length
  const today = p.daily[dayKey(now)]
  const days = dailyStreak(p, now)
  const medals = MEDALS.filter((m) => c.medals[m.id]).length
  const lesson = lessons.find((l) => !learnt.lessons[l.id])
  const finished = lessons.filter((l) => learnt.lessons[l.id]).length
  const live = game && !game.state.result && game.state.plies.length ? game : null
  const mine = games.length + p.solved + p.missed + finished > 0

  const quick = (time: string) =>
    leave(() => {
      writePrefs({ ...readPrefs(), opponent: 'bot', botId: bot.id, time })
      const [baseSec, incSec] = time.split('+').map(Number)
      session.start({ opponent: bot, color: Math.random() < 0.5 ? 'w' : 'b', names: { w: '', b: '' }, timeControl: { baseSec, incSec } })
      go('play')
    })
  const review = (g: SavedGame) => {
    openReplay(importPgn(g.pgn), g.pgn, g.you)
    go('review')
  }

  // Asked once, on the very first visit. It must not vanish halfway, when the first answer is saved.
  const [first] = useState(() => !c.level && !c.name && !mine && !live)
  if (first && !met) return <Welcome />
  const title = c.name || greeting(new Date(now).getHours())
  return (
    <main className="mx-auto w-full max-w-6xl p-3 pb-0 wide:p-6 xl:p-8">
      <header className="mb-3 flex items-center gap-3 wide:mb-5">
        <button type="button" onClick={() => go('you')} aria-label="Your profile" className="shrink-0 rounded-lg">
          {c.face ? (
            <Avatar spec={c.face} close className="w-11 wide:w-14" />
          ) : (
            <span className="grid size-11 place-items-center rounded-lg bg-raised wide:size-14">
              <Art name="you" plain className="size-6 text-muted wide:size-7" />
            </span>
          )}
        </button>
        <h1 className="min-w-0 flex-1 truncate font-display text-[1.3rem] leading-tight wide:text-3xl">{title}</h1>
        <span className="flex gap-1 wide:hidden">
          <Round label="Style" Icon={Palette} onClick={() => go('style')} />
          <Round label="Settings" Icon={Settings2} onClick={() => go('settings')} />
        </span>
      </header>

      <div className="mb-4 grid grid-cols-4 gap-3 max-wide:hidden">
        <Button look="gold" className="min-h-18 text-xl" onClick={() => (live ? go('play') : leave(() => go('play')))}>
          <Art name="play" plain className="size-6" /> {live ? 'Continue' : 'Play'}
        </Button>
        {(
          [
            ['bots', 'Play bots', () => go('bots')],
            ['battle', 'Play a friend', () => leave(() => (writePrefs({ ...readPrefs(), opponent: 'local' }), go('play')))],
            ['analysis', 'Analysis', () => go('analysis')],
          ] as const
        ).map(([art, label, to]) => (
          <Button key={label} className="min-h-18 font-display text-lg max-xl:text-base" onClick={to}>
            <Art name={art} plain className="size-5.5 text-gold" /> {label}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 wide:gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <div className="grid gap-2.5 md:grid-cols-3 md:gap-3">
            {live ? (
              <Feature
                testid="home-play"
                label="Continue"
                title="Your game is waiting"
                text={`${rival ? `Against ${rival.name}` : `${live.state.config.players.w.name} against ${live.state.config.players.b.name}`}, move ${Math.ceil(live.state.plies.length / 2)}`}
                action="Continue"
                onClick={() => go('play')}
              >
                <MiniBoard fen={live.fen} className="w-full" />
              </Feature>
            ) : (
              <Feature
                testid="home-play"
                label={`Play ${bot.name}, 10 min`}
                title={bot.name}
                text={
                  <>
                    <b className="text-ink tabular-nums">{bot.elo}</b> {STYLE_INFO[bot.style].name}
                  </>
                }
                action="Play 10 min"
                onClick={() => quick('600+0')}
              >
                <Avatar spec={bot.avatar} className="w-full" />
              </Feature>
            )}
            <Feature
              testid="home-daily"
              label="Today's puzzle. Open it"
              title="Today's puzzle"
              text={today === 'solved' ? (days > 1 ? `Solved, ${days} days in a row` : 'Solved. A new one comes tomorrow.') : daily ? `${colorName(sideOf(daily.puzzle))} to move` : 'One moment…'}
              action={today === 'solved' ? 'Look again' : 'Solve it'}
              onClick={() => go('puzzles', 'daily')}
            >
              <MiniBoard fen={daily?.fen ?? EMPTY} side={daily ? sideOf(daily.puzzle) : 'w'} className="w-full" />
            </Feature>
            <Feature
              label={lesson ? `Next lesson: ${lesson.title}` : 'Lessons'}
              title={lesson ? lesson.title : lessons.length ? 'Every lesson done' : 'Lessons'}
              text={finished ? `Next lesson, ${finished} of ${lessons.length} done` : 'Your first lesson'}
              action={finished ? 'Go on' : 'Start'}
              onClick={() => go('learn', lesson?.id)}
            >
              <MiniBoard fen={lesson ? busiest(lesson) : DEFAULT_POSITION} className="w-full" />
            </Feature>
          </div>

          {(mine || c.level) && (
            <section aria-label="Your progress" className={`${card} mt-3 grid grid-cols-4 divide-x divide-line/60 overflow-hidden`} data-testid="home-stats">
              <Stat label="Rating" value={showRating(c.rating)} onClick={() => go('you')} />
              <Stat label="Puzzles" value={String(Math.round(p.rating.rating))} onClick={() => go('puzzles')} />
              <Stat label="Accuracy" value={accuracy === null ? '–' : accuracy.toFixed(0)} onClick={() => go('report')} />
              <Stat label="Beaten" value={String(beaten(c))} onClick={() => go('bots')} />
            </section>
          )}

          <section aria-label="Get better" className={`${card} mt-3 grid divide-line/60 overflow-hidden max-md:divide-y md:grid-cols-2 md:divide-x`}>
            <Row art="mistakes" title={slips ? `${slips} of your own mistakes to put right` : 'Learn from your own mistakes'} onClick={() => go('mistakes')}>
              {slips ? 'Positions from your games, ready now' : 'Your games become your training'}
            </Row>
            <Row art="puzzle" title="Rated puzzles" onClick={() => go('puzzles', 'rated')}>
              Always matched to your level
            </Row>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <Goals now={now} />
          <div className="grid grid-cols-2 gap-2.5">
            <Small art="medals" title="Medals" text={`${medals} of ${MEDALS.length}`} onClick={() => go('you')} />
            <Small art="rush3" title="Rush" text={p.best['rush-3'] ? `Best ${p.best['rush-3']}` : '3 minutes'} onClick={() => go('puzzles', 'rush-3')} />
            <Small art="bots" title="Bots" text={`All ${ROSTER.length} of them`} onClick={() => go('bots')} className="wide:hidden" />
            <Small art="style" title="Style" text="Pieces, boards, fonts" onClick={() => go('style')} className="wide:hidden" />
          </div>
        </div>
      </div>

      {!!games.length && (
        <section aria-label="Recent games" className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-xl">Recent games</h2>
            <Button className="bg-transparent text-gold!" onClick={() => go('import')}>
              All games
            </Button>
          </div>
          <ul className={`${card} divide-y divide-line/60 overflow-hidden`}>
            {games.slice(0, 4).map((g) => {
              const o = outcomeOf(g)
              const d = digests[g.id]
              return (
                <li key={g.id}>
                  <button type="button" onClick={() => review(g)} className="flex min-h-17 w-full items-center gap-4 px-3 py-2 text-left hover:bg-raised sm:px-4">
                    <Outcome name={g.you === 'w' ? g.black : g.you ? g.white : ''} how={o} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{g.you ? (g.you === 'w' ? g.black : g.white) : `${g.white} against ${g.black}`}</span>
                      <span className="block truncate text-sm text-muted">
                        {o ? RESULT[o] : g.result} in {g.moves} {g.moves === 1 ? 'move' : 'moves'}
                        {d?.opening && `, ${d.opening}`}
                      </span>
                    </span>
                    {d ? (
                      <span className="shrink-0 text-right">
                        <b className="block leading-tight tabular-nums">{d.accuracy.toFixed(0)}</b>
                        <span className="text-xs text-muted">accuracy</span>
                      </span>
                    ) : (
                      <span className="shrink-0 font-semibold text-gold">Review</span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      <div className="h-4 wide:h-8" />
      {/* Always under the thumb. */}
      <div className="sticky bottom-0 -mx-3 bg-ground p-3 pt-2 wide:hidden">
        <Button look="gold" className="min-h-14 w-full text-xl" onClick={() => (live ? go('play') : leave(() => go('play')))}>
          {live ? 'Back to your game' : 'Play'}
        </Button>
      </div>
      {leaveDialog}
    </main>
  )
}

const Round = ({ label, Icon, onClick }: { label: string; Icon: LucideIcon; onClick: () => void }) => (
  <button type="button" aria-label={label} onClick={onClick} className="grid size-11 place-items-center rounded-xl text-ink hover:bg-raised">
    <Icon size={21} />
  </button>
)

/** The fullest position of a lesson makes the best picture of it. */
const busiest = (l: Lesson) => l.steps.reduce((best, s) => ('fen' in s && s.fen.replace(/[^a-z]/gi, '').length > best.replace(/[^a-z]/gi, '').length ? s.fen : best), EMPTY)

/** A picture with something to do. In a row on phones, standing side by side where there is room. */
const Feature = (props: { label: string; title: string; text: ReactNode; action: string; onClick: () => void; testid?: string; children: ReactNode }) => (
  <section aria-label={props.title} data-testid={props.testid} className={`${card} ep-key overflow-hidden`}>
    <button type="button" aria-label={props.label} onClick={props.onClick} className="group flex h-full w-full items-center gap-3.5 p-2.5 text-left hover:bg-raised md:flex-col md:items-stretch md:gap-0 md:p-3">
      <span className="block w-28 shrink-0 overflow-hidden max-[359px]:w-24 md:w-full">{props.children}</span>
      <span className="min-w-0 flex-1 md:mt-3 md:flex md:flex-col">
        <span className="line-clamp-2 font-display text-lg leading-tight md:text-xl">{props.title}</span>
        <span className="mt-0.5 block text-[15px] leading-snug text-muted">{props.text}</span>
        <span className="mt-1.5 inline-flex items-center gap-1 text-[15px] font-bold text-gold md:mt-auto md:pt-3">
          {props.action} <ArrowRight size={16} strokeWidth={2.75} />
        </span>
      </span>
    </button>
  </section>
)

const Stat = ({ label, value, onClick }: { label: string; value: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="flex flex-col-reverse justify-end px-1 py-2.5 text-center hover:bg-raised">
    <span className="text-[13px] leading-tight text-muted">{label}</span>
    <span className="font-display text-2xl leading-tight tabular-nums">{value}</span>
  </button>
)

const Row = ({ art, title, children, onClick }: { art: ArtName; title: string; children: ReactNode; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="flex min-h-17 w-full flex-1 items-center gap-3.5 px-4 py-2.5 text-left hover:bg-raised">
    <Art name={art} className="size-10" />
    <span className="min-w-0 flex-1">
      <span className="block leading-tight font-semibold">{title}</span>
      <span className="block text-sm text-muted">{children}</span>
    </span>
    <ArrowRight size={19} className="shrink-0 text-muted" />
  </button>
)

const Small = ({ art, title, text, onClick, className = '' }: { art: ArtName; title: string; text: string; onClick: () => void; className?: string }) => (
  <button type="button" onClick={onClick} className={`${card} ep-key flex items-center gap-2.5 p-3 pb-3.5 text-left hover:bg-raised ${className}`}>
    <Art name={art} className="size-9 shrink-0" />
    <span>
      <span className="block leading-tight font-semibold">{title}</span>
      <span className="block text-sm text-muted">{text}</span>
    </span>
  </button>
)
