import { Check, Flame } from 'lucide-react'
import { dayKey } from '../puzzles/progress'
import { go } from '../router'
import { Art } from '../ui/Art'
import { activeStreak, goalsMet, goalsOf, useCareer, week, type Deed } from './career'

const WHERE: Record<Deed, () => void> = { games: () => go('play'), wins: () => go('play'), puzzles: () => go('puzzles', 'rated'), learn: () => go('learn') }

/** Today's goals, and the week so far. */
export function Goals({ now, className = '' }: { now: number; className?: string }) {
  const c = useCareer()
  const key = dayKey(now)
  const day = c.days[key]
  const goals = goalsOf(key)
  const days = activeStreak(c, now)
  const met = goalsMet(c, key)
  return (
    <section aria-label="Today's goals" className={`rounded-2xl bg-panel p-4 sm:p-5 ${className}`} data-testid="goals">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg leading-tight">{met === goals.length ? 'All done for today' : "Today's goals"}</h2>
        <p className={`flex shrink-0 items-center gap-1.5 font-semibold ${days ? 'text-gold' : 'text-muted'}`}>
          <Art name="flame" className={`size-6 self-center ${days ? '' : 'opacity-50 grayscale'}`} />
          {days ? `${days} ${days === 1 ? 'day' : 'days'}` : 'No streak yet'}
        </p>
      </div>
      <ol className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-muted" aria-label="The last seven days">
        {week(c, now).map((d) => (
          <li key={d.key} aria-label={`${new Date(d.at).toLocaleDateString(undefined, { weekday: 'long' })}, ${d.met} of 3 goals`}>
            <span className={`mx-auto mb-1 grid size-8 place-items-center rounded-full ${d.met ? 'bg-main text-on-main' : 'bg-raised'} ${d.key === key ? 'ring-2 ring-gold ring-offset-2 ring-offset-panel' : ''}`}>
              {d.met === 3 ? <Flame size={17} fill="currentColor" /> : d.met ? <Check size={17} strokeWidth={3} /> : null}
            </span>
            {new Date(d.at).toLocaleDateString(undefined, { weekday: 'narrow' })}
          </li>
        ))}
      </ol>
      <ul className="mt-3 space-y-1.5">
        {goals.map((g) => {
          const n = Math.min(g.need, day?.[g.deed] ?? 0)
          const done = n >= g.need
          return (
            <li key={g.deed + g.need}>
              <button type="button" onClick={WHERE[g.deed]} className="relative flex min-h-11 w-full items-center gap-3 overflow-hidden rounded-xl bg-raised px-3 text-left font-medium hover:bg-line">
                <span className="absolute inset-y-0 left-0 bg-gold/20 transition-[width] duration-500" style={{ width: `${(100 * n) / g.need}%` }} aria-hidden="true" />
                <span className={`relative grid size-6 shrink-0 place-items-center rounded-full ${done ? 'bg-main text-on-main' : 'border-2 border-muted/60'}`}>{done && <Check size={15} strokeWidth={3.5} />}</span>
                <span className="relative flex-1">{g.text}</span>
                <span className="relative text-sm text-muted tabular-nums">
                  {n} of {g.need}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
