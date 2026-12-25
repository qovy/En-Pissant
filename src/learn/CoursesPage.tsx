import { Compass, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Chess } from 'chess.js'
import { colorName } from '../core/types'
import { STEPS } from '../puzzles/progress'
import { go } from '../router'
import { MiniBoard } from '../board/MiniBoard'
import { Button, Card, Dialog, Head, Page } from '../ui/ui'
import { COURSES, type Course, type Line } from './courses'
import { explorerAt } from './explorerState'
import { dueLines, removeOwn, updateLearnt, useLearnt, type OwnLine } from './progress'

export const ownLine = (o: OwnLine): Line => ({ id: o.id, title: o.title, side: o.side, plies: o.moves.map((san) => ({ san })) })

/** "1. e4 e5 2. Nf3". */
export const lineText = (sans: string[]) => sans.map((san, i) => (i % 2 ? san : `${i / 2 + 1}. ${san}`)).join(' ')

/** The moves that all lines of an opening have in common. */
function shared(course: Course): string[] {
  const first = course.lines[0].plies.map((x) => x.san)
  const end = first.findIndex((san, i) => course.lines.some((l) => l.plies[i]?.san !== san))
  return first.slice(0, end < 0 ? undefined : end)
}
const fens = new Map<string, string>()
/** The position after some moves from the start. Remembered, because every visit asks for all of them. */
function fenOf(sans: string[]): string {
  const key = sans.join(' ')
  if (!fens.has(key)) {
    const chess = new Chess()
    for (const san of sans) chess.move(san)
    fens.set(key, chess.fen())
  }
  return fens.get(key)!
}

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
    <Page title="Opening trainer" size="l" up={{ label: 'Back to Learn', to: () => go('learn') }} lead="See a line once, then play it from memory. It comes back just before you would forget it.">
      <div className="grid gap-2 sm:grid-cols-2">
        <Card big={!!due} art="again" title="Repeat" onClick={() => go('learn', 'repeat')}>
          {due ? `${due} ${due === 1 ? 'line is' : 'lines are'} waiting` : 'Nothing is waiting today'}
        </Card>
        <Card art="explorer" title="Opening explorer" onClick={() => go('learn', 'explorer')}>
          Find lines of your own and save them here
        </Card>
      </div>
      {!!p.own.length && (
        <section>
          <Head>Your own lines</Head>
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
          <Head>With {colorName(side)}</Head>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {COURSES.filter((c) => c.side === side).map((c) => {
              const known = c.lines.filter((l) => p.lines[l.id]).length
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => go('learn', `opening-${c.id}`)} className="flex h-full w-full items-center gap-3.5 rounded-2xl bg-panel p-2.5 text-left hover:bg-raised">
                    <MiniBoard fen={fenOf(shared(c))} side={side} className="w-24" />
                    <span className="min-w-0 flex-1">
                      <span className="block leading-tight font-semibold">{c.title}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-muted">{c.about}</span>
                      <span className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-muted tabular-nums">
                        <span className="flex flex-1 gap-1" aria-hidden="true">
                          {c.lines.map((l, i) => (
                            <span key={l.id} className={`h-1.5 flex-1 rounded-full ${i < known ? 'bg-gold' : 'bg-line'}`} />
                          ))}
                        </span>
                        {known} of {c.lines.length}
                      </span>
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
    </Page>
  )
}

export function CoursePage({ course }: { course: Course }) {
  const p = useLearnt()
  const next = course.lines.find((l) => !p.lines[l.id])
  const explore = () => {
    explorerAt.set({ moves: shared(course), side: course.side })
    go('learn', 'explorer')
  }
  return (
    <Page title={course.title} up={{ label: 'All openings', to: () => go('learn', 'courses') }} lead={`${course.about} You play ${colorName(course.side)}.`}>
      <ol className="grid gap-2">
        {course.lines.map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => go('learn', `line-${l.id}`)} className="flex w-full items-center gap-3.5 rounded-2xl bg-panel p-2.5 pr-4 text-left hover:bg-raised">
              <MiniBoard fen={fenOf(l.plies.map((x) => x.san))} side={course.side} className="w-22" />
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
    </Page>
  )
}
