import { book as bookDeed } from '../career/career'
import { ArrowRight, Eye, Lightbulb, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Board } from '../board/Board'
import { Layout } from '../game/Layout'
import { go } from '../router'
import { playSound } from '../sound/sound'
import { Button, PanelHead } from '../ui/ui'
import { THEMES } from '../puzzles/themes'
import { findCourse } from './courses'
import { findDrill } from './drills'
import { LESSONS, SECTIONS } from './lessons'
import { mark, updateLearnt } from './progress'
import { Rich } from './Rich'
import { fewest, hintMove, sideOf } from './run'
import type { Lesson, Step } from './types'
import { useRun } from './useRun'

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const [at, setAt] = useState(0)
  const [clean, setClean] = useState(true)
  const step = lesson.steps[at]
  const finished = at === lesson.steps.length
  const title = useRef<HTMLHeadingElement>(null)

  const next = () => {
    if (at + 1 === lesson.steps.length) {
      updateLearnt((p) => ({ ...p, lessons: mark(p.lessons, lesson.id, clean ? 'perfect' : 'done') }))
      bookDeed('learn')
      playSound('end')
    }
    setAt(at + 1)
  }
  useEffect(() => {
    if (finished) title.current?.focus({ preventScroll: true })
  }, [finished])

  if (finished) return <Finished lesson={lesson} clean={clean} titleRef={title} onAgain={() => (setAt(0), setClean(true))} />
  return <StepView key={at} lesson={lesson} step={step} at={at} onNext={next} onHelp={() => setClean(false)} />
}

function StepView(props: { lesson: Lesson; step: Step; at: number; onNext: () => void; onHelp: () => void }) {
  const { lesson, step, at, onNext, onHelp } = props
  const r = useRun(step, onHelp)
  const { run } = r
  const [hint, setHint] = useState(0)
  const [picked, setPicked] = useState<number[]>([])
  const nextButton = useRef<HTMLButtonElement>(null)
  const side = sideOf(step)
  const answered = run.done

  useEffect(() => {
    // Enter goes on straight away.
    if (answered) nextButton.current?.focus({ preventScroll: true })
  }, [answered])

  // A hint belongs to one move only.
  const [hintAt, setHintAt] = useState(run.played)
  if (hintAt !== run.played) {
    setHintAt(run.played)
    setHint(0)
  }
  const target = hint ? (step.kind === 'collect' ? (fewest(run.fen, run.left)?.[0] ?? null) : hintMove(run)) : null
  const canHint = step.kind === 'find' || step.kind === 'collect'

  const choose = (i: number) => {
    if (run.done || picked.includes(i)) return
    setPicked([...picked, i])
    if (step.kind === 'ask' && i === step.answer) return r.finish()
    playSound('refuse')
    onHelp()
  }

  const found = step.kind === 'tap' ? step.squares.filter((s) => !run.left.includes(s)) : []
  const view = r.wrong ?? run
  const wordy = hint > 0 && step.kind === 'find' && step.hint

  const say = () => {
    if (step.kind !== 'show' && run.done) {
      if (step.kind !== 'collect') return <Rich text={step.done} />
      return (
        <>
          <Rich text={step.done} />
          <span className="mt-1 block text-sm text-muted">
            {r.showing || run.played <= step.best ? `${run.played} ${run.played === 1 ? 'move' : 'moves'}. It cannot be done faster.` : `You needed ${run.played} moves. It can be done in ${step.best}.`}
          </span>
        </>
      )
    }
    if (r.showing) return 'Watch closely…'
    if (r.wrong) return run.say ? <Rich text={run.say} /> : step.kind === 'tap' ? `Not ${r.wrong.at}.` : 'That is not it. Try again.'
    if (run.say) return <Rich text={run.say} />
    if (hint > 1 && target) return 'Play the move shown by the arrow.'
    if (wordy) return step.hint
    if (hint) return 'Move the marked piece.'
    if (step.kind === 'find' && run.played > (step.lead ? 1 : 0)) return 'Yes! Keep going.'
    if (step.kind === 'tap' && step.squares.length > 1) return `${found.length} of ${step.squares.length} found.`
    if (step.kind === 'collect') return run.left.length === 1 ? 'One drop left.' : `${run.left.length} drops left.`
    return null
  }

  return (
    <Layout
        head={
          <PanelHead back="All lessons" onBack={() => go('learn')} title={lesson.title}>
            <span className="shrink-0 text-sm text-muted tabular-nums">
              {at + 1} of {lesson.steps.length}
            </span>
          </PanelHead>
        }
      roomy
      board={
        <Board
          key={at}
          fen={view.fen}
          orientation={side}
          lastMove={view.lastMove}
          controls={r.free && canHint ? [side] : undefined}
          onMove={r.move}
          onTap={step.kind === 'tap' && !run.done && !r.wrong ? r.tap : undefined}
          askPromotion
          drops={step.kind === 'collect' ? run.left : undefined}
          spots={step.kind === 'tap' ? Object.fromEntries(found.map((s) => [s, 'main' as const])) : run.played ? undefined : step.spots}
          arrowsBelow={run.played ? undefined : step.arrows}
          guide={r.free && target ? (hint > 1 ? { arrow: target, tone: 'third' } : { piece: target.from, tone: 'third' }) : null}
          badge={r.wrong ? { square: r.wrong.at, sign: '✕', colour: '#e8435f' } : null}
        />
      }
      panel={
        <div className="flex flex-1 flex-col gap-3 p-3 wide:p-4" data-testid="lesson">
          <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-raised">
            <div className="h-full rounded-full bg-gold transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${((at + (run.done ? 1 : 0)) / lesson.steps.length) * 100}%` }} />
          </div>
          <p className="text-[1.0625rem] leading-relaxed" data-testid="lesson-text">
            <Rich text={step.text} />
          </p>

          {step.kind === 'ask' && (
            <div className="grid gap-2">
              {step.options.map((o, i) => {
                const right = run.done && i === step.answer
                const wrong = picked.includes(i) && i !== step.answer
                return (
                  <button
                    key={o}
                    type="button"
                    disabled={run.done || wrong}
                    onClick={() => choose(i)}
                    className={`min-h-12 rounded-xl px-4 py-2 text-left font-medium ${right ? 'bg-main text-on-main' : wrong ? 'bg-raised text-muted line-through' : 'bg-raised hover:bg-line disabled:opacity-60'}`}
                  >
                    {o}
                    {right && <span className="sr-only">, right</span>}
                    {wrong && <span className="sr-only">, wrong</span>}
                  </button>
                )
              })}
            </div>
          )}

          <p aria-live="polite" className={`min-h-6 leading-relaxed ${run.done && step.kind !== 'show' ? 'rounded-xl bg-raised p-3 wide:bg-ground/50' : 'font-semibold'}`} data-testid="feedback">
            {say()}
          </p>

          {run.done ? (
            <>
              <Button ref={nextButton} look="gold" className="min-h-13 text-lg" onClick={onNext}>
                {at + 1 === lesson.steps.length ? 'Finish' : 'Next'} <ArrowRight size={20} />
              </Button>
              {step.kind === 'collect' && run.played > step.best && (
                <Button onClick={r.again}>
                  <RotateCcw size={18} /> Try it in {step.best}
                </Button>
              )}
            </>
          ) : (
            step.kind !== 'ask' && (
              <div className="grid grid-cols-2 gap-2">
                {canHint ? (
                  <Button disabled={!r.free || hint > 1} onClick={() => (onHelp(), setHint(hint + 1))}>
                    <Lightbulb size={18} /> {hint ? 'Show the move' : 'Hint'}
                  </Button>
                ) : (
                  <span />
                )}
                {step.kind === 'collect' ? (
                  <Button disabled={!run.played} onClick={r.again}>
                    <RotateCcw size={18} /> Start over
                  </Button>
                ) : (
                  <Button disabled={!r.free} onClick={() => (onHelp(), r.show())}>
                    <Eye size={18} /> Show me
                  </Button>
                )}
              </div>
            )
          )}
        </div>
      }
    />
  )
}

function Finished(props: { lesson: Lesson; clean: boolean; titleRef: React.Ref<HTMLHeadingElement>; onAgain: () => void }) {
  const { lesson, clean, titleRef, onAgain } = props
  const following = LESSONS[LESSONS.indexOf(lesson) + 1]
  const section = SECTIONS.find((s) => s.lessons.includes(lesson))!
  const lastOfSection = section.lessons.at(-1) === lesson
  const more = lesson.more
  const extra = !more
    ? null
    : 'puzzles' in more
      ? { label: `Puzzles: ${THEMES[more.puzzles].name}`, open: () => go('puzzles', `theme-${more.puzzles}`) }
      : 'endgame' in more
        ? { label: `Against the engine: ${findDrill(more.endgame)!.title}`, open: () => go('learn', `endgame-${more.endgame}`) }
        : 'opening' in more
          ? { label: `Learn by heart: ${findCourse(more.opening)!.title}`, open: () => go('learn', `opening-${more.opening}`) }
          : { label: 'Coordinate trainer', open: () => go('learn', 'coordinates') }
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-3 p-6 text-center" data-testid="finished">
      <Drop full={clean} className="mx-auto mt-6 h-24" />
      <h1 ref={titleRef} tabIndex={-1} className="font-display text-3xl font-semibold outline-none">
        {lastOfSection ? `${section.title}: done!` : clean ? 'Perfect!' : 'Lesson done!'}
      </h1>
      <p className="mb-3 text-muted">{clean ? `${lesson.title}, without a single mistake.` : `${lesson.title} is in the bag. Go through it without help to turn the drop gold.`}</p>
      {following && (
        <Button look="gold" className="min-h-14 text-lg" onClick={() => go('learn', following.id)}>
          Next: {following.title} <ArrowRight size={20} />
        </Button>
      )}
      {extra && <Button onClick={extra.open}>{extra.label}</Button>}
      <Button onClick={onAgain}>
        <RotateCcw size={18} /> Do it again
      </Button>
      <Button onClick={() => go('learn')}>All lessons</Button>
    </main>
  )
}

/** The mark of a finished lesson: a ring when it is done, a solid one when it was perfect. */
export function Drop({ full, className }: { full: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="9.25" fill={full ? 'var(--color-main)' : 'none'} stroke={full ? 'var(--color-main)' : 'var(--color-gold)'} strokeWidth="1.5" />
      <path d="M7.8 12.4 L10.7 15.200 L16.2 9.2" fill="none" stroke={full ? 'var(--color-on-main)' : 'var(--color-gold)'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
