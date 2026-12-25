import { Lightbulb, LoaderCircle, MessageCircleMore, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../bots/Avatar'
import type { Bot } from '../bots/types'
import type { Coach } from '../coach/coach'
import { HELP, HELP_INFO } from '../coach/coaches'
import { Bubble } from '../ui/Bubble'
import { useWide } from '../ui/useWide'
import { Button, Choices, Dialog } from '../ui/ui'

const HINT_STEPS = ['Hint', 'Which piece?', 'Which move?', 'That is all']

const small = 'min-h-11 flex-1 px-2 text-sm whitespace-nowrap'

/** What the coach is saying, and the ways to ask for more. */
export function CoachPanel({ coach, bot, yourTurn }: { coach: Coach; bot: Bot; yourTurn: boolean }) {
  const wide = useWide()
  const [choosing, setChoosing] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const { pending, hint, visible, config } = coach
  const warned = pending?.warning

  useEffect(() => {
    // On phones the buttons can start below the fold. A question must be seen to be answered.
    if (warned) box.current?.scrollIntoView({ block: 'nearest' })
  }, [warned])

  const buttons = warned ? (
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
      <Button look="gold" className={`${small} min-w-30`} disabled={!yourTurn || coach.busy || !!pending || hint?.step === 3} onClick={() => void coach.askHint()}>
        <Lightbulb size={17} /> {coach.busy ? 'Looking…' : HINT_STEPS[hint?.step ?? 0]}
      </Button>
      <Button className={`${small} max-wide:px-3`} aria-label="Explain" disabled={!coach.hasMore || !!hint || !!pending} onClick={() => coach.reveal()}>
        <MessageCircleMore size={18} /> <span className="max-wide:hidden">Explain</span>
      </Button>
      <Button className="shrink-0 px-3" aria-label="How much help" onClick={() => setChoosing(true)}>
        <SlidersHorizontal size={18} />
      </Button>
    </>
  )
  const says = warned ? (
    <p className="font-semibold">{warned}</p>
  ) : pending ? (
    <p className="flex items-center gap-2 opacity-75">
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
          {n.label && <b>{n.label}: </b>}
          {n.text}
        </p>
      ))}
      {!visible.length && <p>{yourTurn ? 'Your turn. I am here if you need me.' : 'Thinking about my reply.'}</p>}
    </>
  )

  return (
    <section
      ref={box}
      aria-label="Coach"
      data-testid="coach"
      className="order-first flex scroll-m-2 flex-col gap-2.5 px-2 pb-2 wide:order-none wide:border-b wide:border-line/60 wide:p-4 short:p-2!"
    >
      {/* The buttons sit beside the head, so they stay put however long the remark under it is. */}
      <div className="flex items-center gap-2 wide:gap-3.5">
        <Avatar spec={bot.avatar} close={!wide} className="w-12 shrink-0 wide:w-20 short:w-11" />
        <div className="min-w-0 flex-1 max-[359px]:sr-only">
          <p className="line-clamp-2 font-display text-[15px] leading-[1.15] wide:text-xl short:text-base">{bot.name}</p>
          <p className="hidden text-muted wide:block short:hidden">
            Your coach, <b className="text-gold tabular-nums">{bot.elo}</b>
          </p>
        </div>
        {!wide && <div className="flex shrink-0 gap-1.5 max-[359px]:flex-1">{buttons}</div>}
      </div>
      {/* Tall enough for most remarks, so nothing jumps about. */}
      <Bubble tail={wide ? 40 : 24} tone={warned ? 'loud' : 'plain'} className="px-3.5 py-2.5">
        <div aria-live="polite" className="min-h-10 space-y-1.5 text-[0.95rem] leading-snug [overflow-wrap:anywhere] wide:min-h-16 short:min-h-0 short:text-sm">
          {says}
        </div>
      </Bubble>
      {wide && <div className="flex gap-1.5">{buttons}</div>}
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
