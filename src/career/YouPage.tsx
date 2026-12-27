import { ArrowRight, Dices, Pencil } from 'lucide-react'
import { useId, useState } from 'react'
import { Avatar } from '../bots/Avatar'
import { randomAvatar } from '../bots/custom'
import { FacePicker } from '../bots/FacePicker'
import { ROSTER } from '../bots/roster'
import { useLearnt } from '../learn/progress'
import { useProgress } from '../puzzles/progress'
import { useDigests } from '../report/digest'
import { go } from '../router'
import { Art } from '../ui/Art'
import { Button, field, Head, Page } from '../ui/ui'
import { beaten, rosterStars, settled, showRating, updateCareer, useCareer, weekSummary, type WeekSummary } from './career'
import { Goals } from './Goals'
import { MedalArt } from './Medal'
import { MEDALS, type Facts, type Medal } from './medals'

const card = 'rounded-2xl bg-panel p-4 sm:p-5'

export function YouPage({ edit }: { edit: boolean }) {
  return edit ? <Edit /> : <Overview />
}

function Overview() {
  const c = useCareer()
  const puzzles = useProgress()
  const learnt = useLearnt()
  const digests = useDigests()
  const [now] = useState(() => Date.now())
  const facts: Facts = { career: c, puzzles, learnt, digests, now }
  const earned = MEDALS.filter((m) => c.medals[m.id]).length
  const { won, drawn, lost } = c.total
  const all = won + drawn + lost
  return (
    <Page title="You" size="l" up={{ label: 'Back to Home', to: () => go('home'), phone: true }} className="space-y-4">
      <section aria-label="Profile" className="flex items-center gap-4 sm:gap-5">
        <button type="button" onClick={() => go('you', 'edit')} aria-label="Change your name and face" className="relative w-24 shrink-0 rounded-[18%] sm:w-32">
          {c.face ? (
            <Avatar spec={c.face} className="w-full" />
          ) : (
            <span className="grid aspect-square w-full place-items-center rounded-[18%] bg-raised text-muted">
              <Art name="you" plain className="size-1/2 text-muted" />
            </span>
          )}
          <span className="absolute -right-1.5 -bottom-1.5 grid size-9 place-items-center rounded-full bg-main text-on-main ring-4 ring-ground">
            <Pencil size={16} />
          </span>
        </button>
        <div className="min-w-0">
          <h2 className="font-display text-2xl leading-tight [overflow-wrap:anywhere] sm:text-4xl">{c.name || 'Guest'}</h2>
          <p className="text-muted">
            {earned} of {MEDALS.length} medals, {rosterStars(c)} of {ROSTER.length * 3} stars
          </p>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid content-start gap-4 md:grid-rows-[1fr_auto] md:content-stretch">
        <section aria-label="Your rating" className={`${card} flex flex-col`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-medium text-muted">Your rating</h2>
              <p className="font-display text-5xl leading-none text-gold tabular-nums" data-testid="your-rating">
                {showRating(c.rating)}
              </p>
            </div>
            {!!c.top && (
              <p className="text-right text-sm text-muted">
                Highest
                <b className="block text-lg leading-tight text-ink tabular-nums">{c.top}</b>
              </p>
            )}
          </div>
          {c.history.length > 1 ? <Trend values={c.history} /> : null}
          <p className="mt-3 text-sm text-muted">
            {!c.history.length
              ? 'Play a bot and it starts to move. Games with a coach or with moves taken back do not count.'
              : settled(c.rating)
                ? 'Measured against the bots in this app. Ratings on other sites use other players, so they will differ.'
                : 'The question mark goes away after a few more games.'}
          </p>
        </section>
      <section aria-label="Your record" className={card}>
        <div className="grid grid-cols-3 text-center">
          {(
            [
              ['Won', won],
              ['Drawn', drawn],
              ['Lost', lost],
            ] as const
          ).map(([label, n]) => (
            <p key={label}>
              <b className="block font-display text-3xl leading-tight tabular-nums">{n}</b>
              <span className="text-sm text-muted">{label}</span>
            </p>
          ))}
        </div>
        {!!all && (
          <div className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
            {[won, drawn, lost].map((n, i) => (n ? <span key={i} className={['bg-gold', 'bg-muted', 'bg-line'][i]} style={{ flexGrow: n }} /> : null))}
          </div>
        )}
        <Button className="mt-4 w-full" onClick={() => go('bots')}>
          {beaten(c)} of {ROSTER.length} bots beaten <ArrowRight size={18} />
        </Button>
      </section>
        </div>
        <Goals now={now} />
      </div>

      <WeekCard summary={weekSummary(c, now)} />

      {(['Playing', 'Special wins', 'Puzzles', 'Learning'] as const).map((group) => (
        <section key={group} aria-label={`Medals: ${group}`}>
          <Head>{group}</Head>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
            {MEDALS.filter((m) => m.group === group).map((m) => (
              <Tile key={m.id} medal={m} facts={facts} />
            ))}
          </ul>
        </section>
      ))}
    </Page>
  )
}

/** The last seven days at a glance: what was done, and on which days. */
function WeekCard({ summary }: { summary: WeekSummary }) {
  const { days } = summary
  const most = Math.max(1, ...days.map((d) => d.games + d.puzzles + d.learn))
  const parts = [
    summary.games ? `${summary.games} ${summary.games === 1 ? 'game' : 'games'}${summary.wins ? ` (${summary.wins} won)` : ''}` : '',
    summary.puzzles ? `${summary.puzzles} ${summary.puzzles === 1 ? 'puzzle' : 'puzzles'}` : '',
    summary.learn ? `${summary.learn} ${summary.learn === 1 ? 'lesson or drill' : 'lessons or drills'}` : '',
  ].filter(Boolean)
  const spoken = days
    .map((d) => `${new Date(d.at).toLocaleDateString(undefined, { weekday: 'long' })}: ${d.games} games, ${d.puzzles} puzzles, ${d.learn} lessons`)
    .join('. ')
  return (
    <section aria-label="This week" data-testid="week" className={card}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-muted">This week</h2>
          <p className="font-display text-2xl leading-tight">{parts.length ? parts.join(', ') : 'Nothing yet'}</p>
          <p className="mt-1 text-sm text-muted">
            {summary.activeDays
              ? `Active on ${summary.activeDays} of the last 7 days.`
              : 'Play a game or solve a puzzle and your week shows up here.'}
          </p>
        </div>
        <figure role="img" aria-label={`Activity over the last 7 days. ${spoken}.`} className="flex shrink-0 items-end gap-1.5">
          {days.map((d, i) => {
            const n = d.games + d.puzzles + d.learn
            return (
              <span key={d.key} className="flex w-6 flex-col items-center gap-1">
                <span className="flex h-14 w-full items-end overflow-hidden rounded-lg bg-raised" aria-hidden="true">
                  <span
                    className={`block w-full rounded-md ${i === days.length - 1 ? 'bg-gold' : 'bg-gold/55'}`}
                    style={{ height: n ? `${Math.max(16, Math.round((100 * n) / most))}%` : 0 }}
                  />
                </span>
                <span className={`text-[11px] leading-none ${i === days.length - 1 ? 'font-bold text-ink' : 'text-muted'}`} aria-hidden="true">
                  {new Date(d.at).toLocaleDateString(undefined, { weekday: 'narrow' })}
                </span>
              </span>
            )
          })}
        </figure>
      </div>
    </section>
  )
}

function Tile({ medal, facts }: { medal: Medal; facts: Facts }) {
  const at = facts.career.medals[medal.id]
  const have = Math.min(medal.need, Math.floor(medal.have(facts)))
  return (
    <li className={`flex flex-col items-center rounded-2xl p-3 text-center ${at ? 'bg-panel' : 'border border-line/60'}`}>
      <MedalArt medal={medal} earned={!!at} className="w-18" />
      <h3 className="mt-2 leading-tight font-semibold">{medal.title}</h3>
      <p className="mt-0.5 text-[13px] leading-snug text-muted">{medal.text}</p>
      <div className="mt-auto w-full pt-2 text-xs text-muted">
        {at ? (
          <span className="font-semibold text-gold">Earned {new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
        ) : medal.need > 1 ? (
          <>
            <span className="tabular-nums">
              {have} of {medal.need}
            </span>
            <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-raised" aria-hidden="true">
              <span className="block h-full rounded-full bg-gold" style={{ width: `${(100 * have) / medal.need}%` }} />
            </span>
          </>
        ) : null}
      </div>
    </li>
  )
}

/** The rating after every game, with its lowest and highest value at the side. */
function Trend({ values }: { values: number[] }) {
  const id = useId().replace(/:/g, '')
  const low = Math.min(...values)
  const high = Math.max(...values)
  const span = Math.max(high - low, 40)
  const at = values.map((v, i) => `${(100 * i) / (values.length - 1)},${95 - (90 * (v - low)) / span}`)
  return (
    <figure className="mt-4 flex h-32 gap-2" role="img" aria-label={`Rating over ${values.length - 1} games, from ${values[0]} to ${values.at(-1)}. Lowest ${low}, highest ${high}.`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full min-w-0 flex-1 overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--color-gold)" stopOpacity="0.35" />
            <stop offset="1" stopColor="var(--color-gold)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`0,100 ${at.join(' ')} 100,100`} fill={`url(#${id})`} />
        <polyline points={at.join(' ')} fill="none" stroke="var(--color-gold)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="flex flex-col justify-between text-xs text-muted tabular-nums">
        <span>{high}</span>
        <span>{low}</span>
      </span>
    </figure>
  )
}

function Edit() {
  const c = useCareer()
  const [name, setName] = useState(c.name)
  const [face, setFace] = useState(() => c.face ?? randomAvatar())
  return (
    <Page title="Your name and face" up={{ label: 'Back to your profile', to: () => go('you') }} className="pb-0!">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          updateCareer((x) => ({ ...x, name: name.trim(), face }))
          go('you')
        }}
      >
        <div className="grid gap-5 md:grid-cols-[15rem_1fr]">
          <div className="flex items-center gap-4 md:block">
            <Avatar spec={face} className="w-32 shrink-0 md:w-full" />
            <div className="min-w-0 flex-1 space-y-2 md:mt-3">
              <label className="block">
                <span className="mb-1 block font-semibold">Name</span>
                <input value={name} maxLength={24} autoComplete="off" placeholder="You" onChange={(e) => setName(e.target.value)} className={field} />
              </label>
              <Button className="w-full" onClick={() => setFace(randomAvatar())}>
                <Dices size={18} /> Surprise me
              </Button>
            </div>
          </div>
          <FacePicker value={face} onChange={setFace} />
        </div>
        <p className="mt-3 text-sm text-muted">Only on this device. Nobody else sees it.</p>
        <div className="sticky bottom-0 -mx-4 mt-4 grid grid-cols-2 gap-2 bg-ground p-4">
          <Button className="min-h-13" onClick={() => go('you')}>
            Cancel
          </Button>
          <Button type="submit" look="gold" className="min-h-13">
            Save
          </Button>
        </div>
      </form>
    </Page>
  )
}
