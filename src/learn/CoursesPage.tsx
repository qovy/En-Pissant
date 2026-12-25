import { Compass, History, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Chess } from 'chess.js'
import { colorName } from '../core/types'
import { STEPS } from '../puzzles/progress'
import { go } from '../router'
import { Button, Card, Dialog, PanelHead } from '../ui/ui'
import { COURSES, type Course, type Line } from './courses'
import { explorerAt } from './explorerState'
import { dueLines, removeOwn, updateLearnt, useLearnt, type OwnLine } from './progress'

export const ownLine = (o: OwnLine): Line => ({ id: o.id, title: o.title, side: o.side, plies: o.moves.map((san) => ({ san })) })

/** "1. e4 e5 2. Nf3". */
export const lineText = (sans: string[]) => sans.map((san, i) => (i % 2 ? san : `${i / 2 + 1}. ${san}`)).join(' ')

/** How firmly a line sits, as small bars. */
function Strength({ step }: { step: number | undefined }) {
  return (
    <span className="flex shrink-0 gap-0.5" role="img" aria-label={step === undefined ? 'Not learnt yet' : `Level ${step + 1} of ${STEPS.length}`}>
      {STEPS.map((_, i) => (
        <span key={i} className={`h-4 w-1.5 rounded-full ${step !== undefined && i <= step ? 'bg-gold' : 'bg-line'}`} />
      ))}
    </span>
  )
}

export function CoursesPage() {
  const p = useLearnt()
  const [now] = useState(() => Date.now())
  const [removing, setRemoving] = useState<OwnLine | null>(null)
  const due = dueLines(p, now).length
  return (
    <main className="mx-auto w-full max-w-3xl p-4 pb-10">
      <PanelHead back="Back to Learn" onBack={() => go('learn')} title="Opening trainer" />
      <p className="mt-1 mb-3 text-muted">First you are shown a line, then you play it from memory. Lines come back after a day, three days, a week and so on, just before you would forget them.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Card big={!!due} Icon={History} title="Repeat" onClick={() => go('learn', 'repeat')}>
          {due ? `${due} ${due === 1 ? 'line is' : 'lines are'} waiting` : 'Nothing is waiting today'}
        </Card>
        <Card Icon={Compass} title="Opening explorer" onClick={() => go('learn', 'explorer')}>
          Find lines of your own and save them here
        </Card>
      </div>
      {!!p.own.length && (
        <section>
          <h2 className="mt-5 mb-2 font-display text-xl font-semibold">Your own lines</h2>
          <ul className="grid gap-1.5">
            {p.own.map((o) => (
              <li key={o.id} className="flex items-center gap-1 rounded-xl bg-panel pr-1">
                <button type="button" onClick={() => go('learn', `line-${o.id}`)} className="flex min-h-15 min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-raised">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{o.title}</span>
                    <span className="block truncate text-sm text-muted">
                      {colorName(o.side)}: {lineText(o.moves)}
                    </span>
                  </span>
                  <Strength step={p.lines[o.id]?.step} />
                </button>
                <button type="button" aria-label={`Delete ${o.title}`} onClick={() => setRemoving(o)} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink">
                  <Trash2 size={20} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(['w', 'b'] as const).map((side) => (
        <section key={side}>
          <h2 className="mt-5 mb-2 font-display text-xl font-semibold">With {colorName(side)}</h2>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {COURSES.filter((c) => c.side === side).map((c) => {
              const known = c.lines.filter((l) => p.lines[l.id]).length
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => go('learn', `opening-${c.id}`)} className="flex h-full min-h-15 w-full items-center gap-3 rounded-xl bg-panel px-3 py-2 text-left hover:bg-raised">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{c.title}</span>
                      <span className="block text-sm leading-tight text-muted">{c.about}</span>
                    </span>
                    <span className="shrink-0 text-sm text-muted tabular-nums">
                      {known} of {c.lines.length}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <Dialog open={!!removing} title="Delete this line?" onClose={() => setRemoving(null)}>
        <p className="mb-4">{removing?.title} and what you have learnt of it will be gone.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setRemoving(null)}>Keep it</Button>
          <Button look="danger" onClick={() => (updateLearnt((q) => removeOwn(q, removing!.id)), setRemoving(null))}>
            Delete
          </Button>
        </div>
      </Dialog>
    </main>
  )
}

export function CoursePage({ course }: { course: Course }) {
  const p = useLearnt()
  const next = course.lines.find((l) => !p.lines[l.id])
  const explore = () => {
    // Everything the lines have in common.
    const first = course.lines[0].plies.map((x) => x.san)
    const shared = first.findIndex((san, i) => course.lines.some((l) => l.plies[i]?.san !== san))
    const chess = new Chess()
    explorerAt.set({ moves: first.slice(0, shared < 0 ? undefined : shared).map((san) => chess.move(san).san), side: course.side })
    go('learn', 'explorer')
  }
  return (
    <main className="mx-auto w-full max-w-xl p-4 pb-10">
      <PanelHead back="All openings" onBack={() => go('learn', 'courses')} title={course.title} />
      <p className="mt-1 mb-3 text-muted">
        {course.about} You play {colorName(course.side)}.
      </p>
      <ol className="grid gap-2">
        {course.lines.map((l, i) => (
          <li key={l.id}>
            <button type="button" onClick={() => go('learn', `line-${l.id}`)} className="flex w-full items-center gap-3 rounded-xl bg-panel p-3 text-left hover:bg-raised">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised font-display font-semibold">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{l.title}</span>
                <span className="block text-sm leading-snug text-muted">{lineText(l.plies.map((x) => x.san))}</span>
              </span>
              <Strength step={p.lines[l.id]?.step} />
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-4 grid gap-2">
        <Button look="gold" className="min-h-13 text-lg" onClick={() => go('learn', `line-${(next ?? course.lines[0]).id}`)}>
          {next ? `Learn: ${next.title}` : 'Practise from the top'}
        </Button>
        <Button onClick={explore}>
          <Compass size={18} /> Open in the explorer
        </Button>
      </div>
    </main>
  )
}
