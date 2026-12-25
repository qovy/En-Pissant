import { TrendingDown, TrendingUp } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Bot } from '../bots/types'
import { Button } from '../ui/ui'
import { nextBot, settled, useCareer, type Booked } from './career'
import { Stars, STAR_TEXT } from './Stars'

const TITLE = { won: 'You won!', drawn: 'A draw', lost: 'You lost' }

/** Counts from one number to another, unless less movement is asked for. */
function useCount(from: number, to: number) {
  const [n, setN] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? to : from))
  useEffect(() => {
    if (n === to) return
    const t0 = performance.now() + 350
    let id = requestAnimationFrame(function step(t) {
      const x = Math.min(1, Math.max(0, (t - t0) / 800))
      setN(Math.round(from + (to - from) * (1 - (1 - x) ** 3)))
      if (x < 1) id = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(id)
  }, [from, to]) // eslint-disable-line react-hooks/exhaustive-deps
  return n
}

/** The end of a game against the computer: how it went for you, and what it changed. */
export function ResultCard(props: { booked: Booked; detail: string; canReview: boolean; onReview: () => void; onRematch: () => void; onNew: () => void; onPlay: (bot: Bot) => void }) {
  const { booked: b, detail, canReview, onReview, onRematch, onNew, onPlay } = props
  const career = useCareer()
  const won = b.outcome === 'won'
  const { from, to } = b.rating ?? { from: 0, to: 0 }
  const now = useCount(from, to)
  const [before, after] = b.stars
  const next = won && b.bot ? nextBot(career, b.bot) : null
  const button = won ? 'bg-ground! px-1! text-gold! hover:bg-panel!' : 'px-1!'
  return (
    <div
      className={`order-first m-2 rounded-2xl px-4 py-3 wide:order-none wide:m-3 wide:mb-0 wide:py-4 ${won ? 'ep-won bg-gold text-ground' : 'border border-line bg-panel wide:bg-raised'}`}
      data-testid="result"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-[1.7rem] leading-none wide:text-3xl">{TITLE[b.outcome]}</p>
          <p className={`mt-1 text-sm leading-snug font-medium ${won ? '' : 'text-muted'}`}>{detail[0].toUpperCase() + detail.slice(1)}</p>
        </div>
        {b.rating && (
          <div className="shrink-0 text-right">
            <p className="font-display text-[1.7rem] leading-none tabular-nums wide:text-3xl" data-testid="new-rating" data-to={to}>
              {now}
              {!settled(career.rating) && '?'}
            </p>
            <p className={`mt-1 flex items-center justify-end gap-1 text-sm font-bold tabular-nums ${won ? '' : 'text-muted'}`}>
              {to < from ? <TrendingDown size={15} /> : <TrendingUp size={15} />}
              {to < from ? '−' : '+'}
              {Math.abs(to - from)} rating
            </p>
          </div>
        )}
      </div>
      {b.why && <p className={`mt-1.5 text-sm ${won ? '' : 'text-muted'}`}>{b.why}</p>}
      {b.bot && (won || after > 0) && (
        <p className="mt-2 flex items-center gap-2 text-sm font-medium">
          <Stars n={after} from={before} size={20} dim={won ? 'text-ground/45' : 'text-line'} />
          <span className="min-w-0 leading-tight">{after > before ? (after - before > 1 ? `${after - before} new stars` : 'New star') : after < 3 ? `Next star: ${STAR_TEXT[after].replace(/^./, (c) => c.toLowerCase())}` : 'All three stars'}</span>
        </p>
      )}
      <div className={`mt-2.5 grid gap-2 ${canReview ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {canReview && (
          <Button className={button} onClick={onReview}>
            Review
          </Button>
        )}
        <Button className={button} look={won ? 'plain' : 'gold'} onClick={onRematch}>
          Rematch
        </Button>
        <Button className={button} onClick={onNew}>
          New game
        </Button>
        {next && (
          <Button className={`col-span-full ${button}`} onClick={() => onPlay(next)}>
            <span className="truncate">Next: {next.name}</span> <span className="tabular-nums">{next.elo}</span>
          </Button>
        )}
      </div>
    </div>
  )
}
