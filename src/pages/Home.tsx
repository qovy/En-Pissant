import { ArrowRight, Check, GraduationCap, Microscope, Paintbrush, Play, Puzzle as Piece, Settings, Medal, Target, Timer, UserRound, X } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Board } from '../board/Board'
import { Avatar } from '../bots/Avatar'
import { findBot } from '../bots/custom'
import { ROSTER } from '../bots/roster'
import { beaten, nextBot, showRating, useCareer } from '../career/career'
import { Goals } from '../career/Goals'
import { MEDALS } from '../career/medals'
import { Welcome } from '../career/Welcome'
import { STYLE_INFO } from '../bots/types'
import { importPgn } from '../core/pgn'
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
import { Button } from '../ui/ui'
import { readPrefs, writePrefs } from './newGamePrefs'
import { openReplay } from './replayState'

const greeting = (h: number) => (h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening')
const card = 'rounded-2xl bg-panel'
const RESULT = { won: 'Won', drawn: 'Draw', lost: 'Lost' }

export function Home() {
  const games = useGames()
  const digests = useDigests()
  const p = useProgress()
  const learnt = useLearnt()
  const { game } = useSession()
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

  return (
    <main className="mx-auto w-full max-w-6xl p-4 pb-10 wide:p-6 xl:p-8">
      <header className="mb-5 flex items-center gap-3">
        <button type="button" onClick={() => go('you')} aria-label="Your profile" className="shrink-0 rounded-[18%] wide:hidden">
          {c.face ? (
            <Avatar spec={c.face} close className="w-13" />
          ) : (
            <span className="grid size-13 place-items-center rounded-[18%] bg-raised text-gold">
              <UserRound size={28} />
            </span>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[1.7rem] leading-tight wide:text-4xl">
            {c.name && <span className="block text-base leading-tight font-medium tracking-normal text-muted wide:text-lg">{greeting(new Date(now).getHours())}</span>}
            {c.name || greeting(new Date(now).getHours())}
          </h1>
        </div>
        <span className="flex gap-1 wide:hidden">
          <Round label="Style" Icon={Paintbrush} onClick={() => go('style')} />
          <Round label="Settings" Icon={Settings} onClick={() => go('settings')} />
        </span>
      </header>

      {!c.level && !mine && !live && <Welcome className="mb-4" />}

      <div className="grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <section aria-label="Today's puzzle" className={`${card} overflow-hidden p-3 sm:p-4 max-md:order-2`} data-testid="home-daily">
          <button type="button" onClick={() => go('puzzles', 'daily')} className="group flex h-full w-full flex-col text-left" aria-label="Today's puzzle. Open it">
            <span className="board-box pointer-events-none block w-full" style={{ '--board-max': '100%' } as React.CSSProperties} aria-hidden="true">
              {daily ? <Board fen={daily.fen} orientation={sideOf(daily.puzzle)} lastMove={daily.lastMove} hideCoords /> : <span className="block aspect-square rounded-lg bg-raised" />}
            </span>
            <span className="mt-3.5 flex w-full flex-1 items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block font-display text-xl leading-tight">Today's puzzle</span>
                <span className="block text-muted">
                  {today === 'solved' ? (days > 1 ? `Solved, ${days} days in a row` : 'Solved. A new one comes tomorrow.') : daily ? `${colorName(sideOf(daily.puzzle))} to move. Can you find it?` : 'One moment…'}
                </span>
              </span>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-raised text-gold transition-colors group-hover:bg-gold group-hover:text-ground">
                {today === 'solved' ? <Check size={24} /> : <ArrowRight size={24} />}
              </span>
            </span>
          </button>
        </section>

        <div className="flex min-w-0 flex-col gap-4 max-md:contents">
          <section aria-label="Play" className={`${card} p-4 sm:p-5 max-md:order-1`} data-testid="home-play">
            {live ? (
              <>
                <h2 className="font-display text-2xl leading-tight">Your game is waiting</h2>
                <p className="mt-1 mb-4 text-muted">
                  {live.state.config.players.w.name} against {live.state.config.players.b.name}, move {Math.ceil(live.state.plies.length / 2)}
                </p>
                <Button look="gold" className="min-h-14 w-full text-lg" onClick={() => go('play')}>
                  <Play size={20} fill="currentColor" /> Continue
                </Button>
              </>
            ) : (
              <>
                <div className="mb-4 flex items-center gap-4">
                  <Avatar spec={bot.avatar} className="w-20 shrink-0 sm:w-24" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-muted">Next opponent</p>
                    <h2 className="truncate font-display text-2xl leading-tight sm:text-3xl">{bot.name}</h2>
                    <p>
                      <b className="text-gold tabular-nums">{bot.elo}</b> <span className="text-muted">{STYLE_INFO[bot.style].name}</span>
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['180+2', '3 + 2', 'Blitz'],
                    ['600+0', '10 min', 'Rapid'],
                    ['900+10', '15 + 10', 'Rapid'],
                  ].map(([time, label, speed], i) => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => quick(time)}
                      aria-label={`Play ${bot.name}, ${label}`}
                      className={`flex min-h-16 flex-col items-center justify-center rounded-xl font-display text-xl leading-tight ${i === 1 ? 'bg-gold text-ground hover:bg-gold-lit' : 'bg-raised hover:bg-line'}`}
                    >
                      {label}
                      <span className={`text-xs font-semibold tracking-normal ${i === 1 ? '' : 'text-muted'}`}>{speed}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button className="bg-transparent text-muted hover:text-ink" onClick={() => go('bots')}>
                All {ROSTER.length} bots
              </Button>
              <Button className="bg-transparent text-muted hover:text-ink" onClick={() => leave(() => go('play'))}>
                More options
              </Button>
            </div>
          </section>

          <Goals now={now} className="flex-1 max-md:order-1" />
        </div>
      </div>

      {(mine || c.level) && (
        <section aria-label="Your progress" className="mt-4 grid grid-cols-4 gap-2 sm:gap-3" data-testid="home-stats">
          <Stat label="Rating" value={showRating(c.rating)} onClick={() => go('you')} />
          <Stat label="Puzzles" value={String(Math.round(p.rating.rating))} onClick={() => go('puzzles')} />
          <Stat label="Accuracy" value={accuracy === null ? '–' : accuracy.toFixed(0)} onClick={() => go('report')} />
          <Stat label="Bots beaten" value={String(beaten(c))} onClick={() => go('bots')} />
        </section>
      )}

      <section aria-label="Get better" className={`${card} mt-4 grid divide-line/60 overflow-hidden max-md:divide-y md:grid-cols-3 md:divide-x`}>
        <Row Icon={Target} title={slips ? `${slips} of your own mistakes to put right` : 'Learn from your own mistakes'} onClick={() => go('mistakes')}>
          {slips ? 'Positions from your games, ready now' : 'Your games become your training'}
        </Row>
        <Row Icon={GraduationCap} title={lesson ? lesson.title : lessons.length ? 'Every lesson done' : 'Lessons'} onClick={() => go('learn', lesson?.id)}>
          {finished ? `Next lesson, ${finished} of ${lessons.length} done` : 'Your first lesson'}
        </Row>
        <Row Icon={Piece} title="Rated puzzles" onClick={() => go('puzzles', 'rated')}>
          Always matched to your level
        </Row>
      </section>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
        <Small Icon={Medal} title="Medals" text={`${medals} of ${MEDALS.length} earned`} onClick={() => go('you')} />
        <Small Icon={Timer} title="Puzzle rush" text={p.best['rush-3'] ? `Best ${p.best['rush-3']}` : 'Three minutes'} onClick={() => go('puzzles', 'rush-3')} />
        <Small Icon={Microscope} title="Analysis" text="Any position" onClick={() => go('analysis')} />
        <Small Icon={Paintbrush} title="Make it yours" text="42 piece sets, 50 boards" onClick={() => go('style')} />
      </div>

      {!!games.length && (
        <section aria-label="Recent games" className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-xl">Recent games</h2>
            <Button className="bg-transparent text-gold" onClick={() => go('import')}>
              All games
            </Button>
          </div>
          <ul className={`${card} divide-y divide-line/60 overflow-hidden`}>
            {games.slice(0, 4).map((g) => {
              const o = outcomeOf(g)
              const d = digests[g.id]
              return (
                <li key={g.id}>
                  <button type="button" onClick={() => review(g)} className="flex min-h-15 w-full items-center gap-3 px-3 py-2 text-left hover:bg-raised sm:px-4">
                    <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${o === 'won' ? 'bg-gold text-ground' : 'bg-raised text-muted'}`} aria-hidden="true">
                      {o === 'won' ? <Check size={18} strokeWidth={3} /> : o === 'lost' ? <X size={18} strokeWidth={3} /> : '='}
                    </span>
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
      {leaveDialog}
    </main>
  )
}

const Round = ({ label, Icon, onClick }: { label: string; Icon: typeof X; onClick: () => void }) => (
  <button type="button" aria-label={label} onClick={onClick} className="grid size-11 place-items-center rounded-full bg-raised text-ink hover:bg-line">
    <Icon size={20} />
  </button>
)

const Stat = ({ label, value, onClick }: { label: string; value: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className={`${card} flex flex-col-reverse justify-end px-1.5 py-3 text-center hover:bg-raised`}>
    <span className="text-[13px] leading-tight text-muted">{label}</span>
    <span className="font-display text-2xl leading-tight tabular-nums">{value}</span>
  </button>
)

const Row = ({ Icon, title, children, onClick }: { Icon: typeof X; title: string; children: ReactNode; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="flex min-h-17 w-full flex-1 items-center gap-3.5 px-4 py-2.5 text-left hover:bg-raised">
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-raised text-gold">
      <Icon size={21} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block leading-tight font-semibold">{title}</span>
      <span className="block text-sm text-muted">{children}</span>
    </span>
    <ArrowRight size={19} className="shrink-0 text-muted" />
  </button>
)

const Small = ({ Icon, title, text, onClick }: { Icon: typeof X; title: string; text: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className={`${card} flex flex-col gap-2.5 p-3.5 text-left hover:bg-raised`}>
    <Icon size={22} className="text-gold" />
    <span>
      <span className="block leading-tight font-semibold">{title}</span>
      <span className="block text-sm text-muted">{text}</span>
    </span>
  </button>
)
