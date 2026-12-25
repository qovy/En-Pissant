import { ArrowRight } from 'lucide-react'
import { NEW_RATING } from '../core/glicko'
import { getProgress, update } from '../puzzles/progress'
import { go } from '../router'
import { chooseLevel, LEVELS, updateCareer, type LevelId } from './career'

/** One question on the first visit, so that opponents and puzzles fit from the start. */
export function Welcome({ className = '' }: { className?: string }) {
  const choose = (id: LevelId, rating: number) => {
    updateCareer((c) => chooseLevel(c, id))
    const p = getProgress()
    if (!p.history.length) update((x) => ({ ...x, rating: { ...NEW_RATING, rating: Math.max(400, rating) } }))
    if (id === 'new') go('learn', 'board')
  }
  return (
    <section aria-label="Welcome" className={`rounded-2xl bg-panel p-4 sm:p-6 ${className}`} data-testid="welcome">
      <h2 className="font-display text-2xl leading-tight">How well do you play?</h2>
      <p className="mt-1 mb-4 text-muted">Then opponents and puzzles will suit you from the start. They adjust as you play.</p>
      <div className="grid gap-2 md:grid-cols-5">
        {LEVELS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => choose(l.id, l.rating)}
            className="group flex min-h-13 items-center justify-between gap-3 rounded-xl bg-raised px-4 py-2 text-left leading-snug font-semibold hover:bg-gold hover:text-ground md:min-h-24 md:flex-col md:items-start md:py-4"
          >
            {l.name}
            <ArrowRight size={19} className="shrink-0 text-gold group-hover:text-ground" />
          </button>
        ))}
      </div>
    </section>
  )
}
