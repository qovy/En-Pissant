import { Check } from 'lucide-react'
import { useState } from 'react'
import { go } from '../router'
import { Art } from '../ui/Art'
import { Card } from '../ui/ui'
import { COURSES } from './courses'
import { DRILLS } from './drills'
import { Drop } from './LessonPage'
import { LESSONS, SECTIONS } from './lessons'
import { dueLines, useLearnt } from './progress'

export function LearnHub() {
  const p = useLearnt()
  const [now] = useState(() => Date.now())
  const finished = LESSONS.filter((l) => p.lessons[l.id]).length
  const next = LESSONS.find((l) => !p.lessons[l.id])
  const known = Object.keys(p.lines).length
  const due = dueLines(p, now).length
  const ends = DRILLS.filter((d) => p.endgames[d.id]).length
  const best = Math.max(0, ...Object.values(p.coords))
  const here = next && SECTIONS.find((s) => s.lessons.includes(next))!.id

  return (
    <main className="mx-auto w-full max-w-4xl p-4 pb-10 wide:p-6">
      <h1 className="mb-1 flex items-center gap-3 font-display text-3xl font-semibold">
        <Art name="learn" className="size-10" /> Learn
      </h1>
      <p className="mb-3 text-muted">
        {finished ? `${finished} of ${LESSONS.length} lessons done.` : `${LESSONS.length} short lessons, from the very first move to advanced ideas.`} Start wherever you like.
      </p>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <div className="col-span-2 grid">
          <Card big art="learn" title={next ? (finished ? 'Continue' : 'Start here') : 'Every lesson done!'} onClick={() => go('learn', (next ?? LESSONS[0]).id)}>
            {next ? next.title : 'You can always go through them again.'}
          </Card>
        </div>
        <Card tile art="openings" title="Opening trainer" onClick={() => go('learn', 'courses')}>
          {due ? `${due} ${due === 1 ? 'line' : 'lines'} to repeat today` : known ? `${known} ${known === 1 ? 'line' : 'lines'} learnt` : `${COURSES.length} openings to learn by heart`}
        </Card>
        <Card tile art="explorer" title="Opening explorer" onClick={() => go('learn', 'explorer')}>
          What people really play, and how it ends
        </Card>
        <Card tile art="endgames" title="Endgame practice" onClick={() => go('learn', 'drills')}>
          {ends ? `${ends} of ${DRILLS.length} done` : `${DRILLS.length} endings against the engine`}
        </Card>
        <Card tile art="coordinates" title="Coordinates" onClick={() => go('learn', 'coordinates')}>
          {best ? `Your best is ${best}` : 'Know every square by name'}
        </Card>
      </div>

      {SECTIONS.map((s, n) => {
        const did = s.lessons.filter((l) => p.lessons[l.id]).length
        return (
          <details key={s.id} open={s.id === here || undefined} className="group mt-3 rounded-2xl bg-panel" data-testid={`section-${s.id}`}>
            <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-2xl p-3 hover:bg-raised [&::-webkit-details-marker]:hidden">
              <span className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-lg font-semibold ${did === s.lessons.length ? 'bg-gold text-ground' : 'bg-raised group-open:bg-line'}`}>
                {did === s.lessons.length ? <Check size={22} aria-label="Done" /> : n + 1}
              </span>
              <span className="min-w-0 flex-1">
                <h2 className="font-display text-lg leading-tight font-semibold">{s.title}</h2>
                <span className="block text-sm text-muted">{s.about}</span>
              </span>
              <span className="shrink-0 text-sm text-muted tabular-nums">
                {did} of {s.lessons.length}
              </span>
            </summary>
            <ol className="px-3 pb-3">
              {s.lessons.map((l) => {
                const how = p.lessons[l.id]
                return (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => go('learn', l.id)}
                      aria-current={l === next ? 'step' : undefined}
                      className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-raised aria-[current]:bg-raised"
                    >
                      <span className="grid w-10 shrink-0 place-items-center">
                        {how ? <Drop full={how === 'perfect'} className="h-7" /> : <span className={`size-2.5 rounded-full ${l === next ? 'bg-gold' : 'bg-line'}`} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block leading-tight font-medium">{l.title}</span>
                        <span className="block text-sm leading-tight text-muted">{l.about}</span>
                      </span>
                      {how && <span className="sr-only">{how === 'perfect' ? 'Done without a mistake' : 'Done'}</span>}
                    </button>
                  </li>
                )
              })}
            </ol>
          </details>
        )
      })}
    </main>
  )
}
