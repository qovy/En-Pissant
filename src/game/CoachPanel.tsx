import { Lightbulb, LoaderCircle, MessageCircleMore, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Coach } from '../coach/coach'
import { HELP, HELP_INFO } from '../coach/coaches'
import { Button, Choices, Dialog } from '../ui/ui'

const HINT_STEPS = ['Hint', 'Which piece?', 'Which move?', 'That is all']

const small = 'min-h-11 flex-1 px-2 text-sm whitespace-nowrap'

/** What the coach is saying, and the ways to ask for more. */
export function CoachPanel({ coach, yourTurn }: { coach: Coach; yourTurn: boolean }) {
  const [choosing, setChoosing] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const { pending, hint, visible, config } = coach
  const warned = pending?.warning

  useEffect(() => {
    // On phones the buttons can start below the fold. A question must be seen to be answered.
    if (warned) box.current?.scrollIntoView({ block: 'nearest' })
  }, [warned])

  return (
    <section
      ref={box}
      aria-label="Coach"
      data-testid="coach"
      className={`order-first m-2 mt-0 flex scroll-m-2 flex-col gap-2 rounded-2xl p-2.5 wide:order-none wide:mt-2 wide:p-3 wide:mx-3 ${warned ? 'bg-ink text-ground' : 'bg-panel wide:bg-raised'}`}
    >
      {/* Tall enough for most remarks, so nothing jumps about. */}
      <div aria-live="polite" className="min-h-15 space-y-1.5 text-[0.95rem] leading-snug [overflow-wrap:anywhere]">
        {warned ? (
          <p className="font-medium">{warned}</p>
        ) : pending ? (
          <p className="flex items-center gap-2 text-muted">
            <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" /> Looking at your move…
          </p>
        ) : hint ? (
          <p>{hint.text}</p>
        ) : coach.broken ? (
          <p>I could not load my chess engine, so I cannot give advice. You can still play on.</p>
        ) : (
          <>
            {visible.map((n, i) => (
              <p key={i}>
                {n.label && (
                  <b className={n.tone === 'good' ? 'text-gold' : n.tone === 'bad' ? 'text-danger' : ''}>{n.label}: </b>
                )}
                {n.text}
              </p>
            ))}
            {!visible.length && <p className="text-muted">{yourTurn ? 'Your turn. I am here if you need me.' : 'Thinking about my reply.'}</p>}
          </>
        )}
      </div>
      {/* On phones the buttons come first, so they stay put however long the remark is. A warning is read before it is answered. */}
      <div className={`flex gap-1.5 ${warned ? '' : 'order-first wide:order-none'}`}>
        {warned ? (
          <>
            <Button look="gold" className={small} onClick={() => coach.takeBack()}>
              Let me rethink
            </Button>
            <Button className={small} onClick={() => coach.playAnyway()}>
              Play it anyway
            </Button>
          </>
        ) : coach.broken ? (
          <Button look="gold" className={small} onClick={() => coach.retry()}>
            Try again
          </Button>
        ) : (
          <>
            <Button look="gold" className={small} disabled={!yourTurn || coach.busy || !!pending || hint?.step === 3} onClick={() => void coach.askHint()}>
              <Lightbulb size={17} /> {coach.busy ? 'Looking…' : HINT_STEPS[hint?.step ?? 0]}
            </Button>
            <Button className={`${small} bg-raised wide:bg-line`} disabled={!coach.hasMore || !!hint || !!pending} onClick={() => coach.reveal()}>
              <MessageCircleMore size={17} /> Explain
            </Button>
            <Button className="shrink-0 bg-raised px-3 wide:bg-line" aria-label="How much help" onClick={() => setChoosing(true)}>
              <SlidersHorizontal size={18} />
            </Button>
          </>
        )}
      </div>
      <Dialog open={choosing} title="How much help?" onClose={() => setChoosing(false)}>
        <Choices
          label="From now on"
          value={config.help}
          onChange={(h) => coach.setHelp(h)}
          options={HELP.map((h) => ({ value: h, label: HELP_INFO[h].name }))}
        />
        <p className="mt-3 text-muted">{HELP_INFO[config.help].about}</p>
        <p className="mt-2 text-sm text-muted">With less than 15 seconds on your clock, I stop checking moves so you do not lose time.</p>
      </Dialog>
    </section>
  )
}
