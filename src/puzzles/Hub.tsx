import { useEffect, useState } from 'react'
import { Avatar } from '../bots/Avatar'
import { useMyBots } from '../bots/custom'
import { ROSTER } from '../bots/roster'
import { useDigests } from '../report/digest'
import { dueMistakes, ownMistakes } from '../report/stats'
import { go } from '../router'
import { useGames } from '../storage/games'
import { Art } from '../ui/Art'
import { Card, Dialog } from '../ui/ui'
import { useKept } from './offline'
import { dailyStreak, dayKey, dueNow, useProgress } from './progress'
import { puzzles } from './source'
import { THEME_GROUPS } from './themes'

/** The last hundred ratings, as a plain line. */
function Trend({ history }: { history: number[] }) {
  if (history.length < 5) return null
  const low = Math.min(...history) - 10
  const high = Math.max(...history) + 10
  const points = history.map((r, i) => `${(i / (history.length - 1)) * 100},${40 - ((r - low) / (high - low)) * 40}`).join(' ')
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={`Your rating went from ${history[0]} to ${history.at(-1)} over the last ${history.length} rated puzzles`} className="h-12 w-full">
      <polyline points={points} fill="none" stroke="var(--color-gold)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`

export function Hub() {
  const p = useProgress()
  const kept = useKept()
  const mine = useMyBots()
  const [now] = useState(() => Date.now())
  const [index, setIndex] = useState<{ total: number; counts: Record<string, number> } | null>(null)
  const [picking, setPicking] = useState(false)

  useEffect(() => {
    let off = false
    puzzles.index().then(
      (i) => {
        if (off) return
        const counts = Object.fromEntries(i.themes.map((t, k) => [t, i.chunks.reduce((s, c) => s + c.themes[k], 0)]))
        setIndex({ total: i.total, counts })
      },
      () => {},
    )
    return () => {
      off = true
    }
  }, [])

  const today = p.daily[dayKey(now)]
  const days = dailyStreak(p, now)
  const due = dueNow(p, now).length
  const own = ownMistakes(useGames(), useDigests())
  const slips = dueMistakes(own, now).length
  const waiting = p.again.length
  const tried = p.solved + p.missed
  const { won, drawn, lost } = p.battles
  const bots = [...ROSTER, ...mine].sort((a, b) => a.elo - b.elo)

  return (
    <main className="mx-auto w-full max-w-5xl p-4 pb-10 wide:p-6">
      <h1 className="mb-3 flex items-center gap-3 font-display text-3xl font-semibold">
        <Art name="puzzle" className="size-9" /> Puzzles
      </h1>

      <section aria-label="Your progress" className="mb-4 rounded-lg border border-line/60 bg-panel p-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted">Your puzzle rating</p>
            <p className="text-4xl leading-none font-extrabold text-gold tabular-nums" data-testid="hub-rating">
              {Math.round(p.rating.rating)}
              {/* Still a guess after only a few puzzles. */}
              {p.rating.rd > 110 && <span aria-label="not settled yet">?</span>}
            </p>
          </div>
          <dl className="flex gap-4 text-right text-sm">
            {p.top > 0 && (
              <div>
                <dt className="text-muted">Highest</dt>
                <dd className="font-semibold tabular-nums">{p.top}</dd>
              </div>
            )}
            <div>
              <dt className="text-muted">Solved</dt>
              <dd className="font-semibold tabular-nums">{p.solved.toLocaleString('en')}</dd>
            </div>
            <div className="max-[359px]:hidden">
              <dt className="text-muted">Best run</dt>
              <dd className="font-semibold tabular-nums">{p.bestStreak} in a row</dd>
            </div>
          </dl>
        </div>
        <Trend history={p.history} />
        {!tried && <p className="mt-2 text-sm text-muted">Solve a few and your rating will quickly find your level.</p>}
      </section>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <Card big className="col-span-2 lg:col-span-1" onClick={() => go('puzzles', 'rated')} art="puzzle" title="Solve puzzles">
          Rated, and matched to your level
        </Card>
        <Card onClick={() => go('puzzles', 'daily')} tile art="daily" title="Today's puzzle">
          {today === 'solved' ? 'Solved' : today ? 'Tried' : 'Not tried yet'}
          {days > 0 && `, ${plural(days, 'day')} in a row`}
        </Card>
        <Card onClick={() => go('puzzles', 'rush-3')} tile art="rush3" title="3-minute rush">
          {p.best['rush-3'] ? `Your best is ${p.best['rush-3']}` : 'As many as you can'}
        </Card>
        <Card onClick={() => go('puzzles', 'rush-5')} tile art="rush5" title="5-minute rush">
          {p.best['rush-5'] ? `Your best is ${p.best['rush-5']}` : 'Same rush, longer legs'}
        </Card>
        <Card onClick={() => go('puzzles', 'survival')} tile art="survival" title="Survival">
          {p.best.survival ? `Your best is ${p.best.survival}` : 'No clock, three lives'}
        </Card>
        <Card tile art="battle" title="Battle a bot" onClick={() => setPicking(true)}>
          {won + drawn + lost ? `${won} won, ${drawn} drawn, ${lost} lost` : 'Same puzzles, same clock'}
        </Card>
        <Card onClick={() => go('puzzles', due ? 'again' : 'practise')} tile art="again" title="Second chances">
          {due ? `${due} ready now` : waiting ? `${waiting} waiting. Practise early` : 'Puzzles you miss come back here'}
          {p.learnt > 0 && `, ${p.learnt} learnt`}
        </Card>
        <Card onClick={() => go('mistakes')} art="mistakes" className="max-lg:col-span-2" title="Your own mistakes">
          {slips ? `${slips} ready now` : own.length ? 'Nothing due right now' : 'Made from the games you play'}
        </Card>
      </div>

      {THEME_GROUPS.map((g) => {
        const themes = Object.entries(g.themes).filter(([k]) => !index || index.counts[k])
        return (
          !!themes.length && (
            <section key={g.title}>
              <h2 className="mt-6 mb-2 font-display text-xl font-semibold">{g.title}</h2>
              <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {themes.map(([k, t]) => {
                  const mine = p.themes[k]
                  return (
                    <li key={k}>
                      <button
                        type="button"
                        onClick={() => go('puzzles', `theme-${k}`)}
                        className="flex h-full min-h-15 w-full items-center gap-3 rounded-lg bg-panel px-3 py-2 text-left hover:bg-raised"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{t.name}</span>
                          <span className="block text-sm leading-tight text-muted">{t.about}</span>
                        </span>
                        {mine && (
                          <span className="shrink-0 text-sm font-semibold tabular-nums" title={`${mine[0]} of ${mine[1]} solved`}>
                            {Math.round((mine[0] / mine[1]) * 100)}%
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        )
      })}

      <p className="mt-6 text-sm text-muted" data-testid="puzzle-count">
        {index ? `${index.total.toLocaleString('en')} puzzles from the open Lichess database.` : ''}{' '}
        {kept === 1 ? 'All of them are saved on this device.' : kept > 0 ? `Saving them for offline use: ${Math.floor(kept * 100)}%.` : ''}
      </p>

      <Dialog open={picking} title="Who do you want to battle?" onClose={() => setPicking(false)} wide>
        <ul className="grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto min-[480px]:grid-cols-4">
          {bots.map((b) => (
            <li key={b.id}>
              <button type="button" onClick={() => go('puzzles', `battle-${b.id}`)} className="flex h-full w-full flex-col items-center rounded-lg bg-raised p-2 text-center hover:bg-line">
                <Avatar spec={b.avatar} className="w-full" />
                <span className="mt-1 line-clamp-2 text-sm leading-tight font-semibold">{b.name}</span>
                <span className="text-sm font-semibold text-gold tabular-nums">{b.elo}</span>
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </main>
  )
}
