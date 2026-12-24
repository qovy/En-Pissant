import { useId } from 'react'
import { ELO_MAX, ELO_MIN } from './types'

/** What to expect, in terms of how the bots really choose their moves. */
function level(elo: number): string {
  if (elo < 400) return 'Just learned the rules. Often leaves pieces to be taken.'
  if (elo < 700) return 'Beginner. Takes what it can, but misses many threats.'
  if (elo < 1000) return 'Casual player. Sees simple threats, loses a piece every so often.'
  if (elo < 1320) return 'Keen player. Sensible moves, with a few real slips per game.'
  if (elo < 1700) return 'Club player. You will need a plan.'
  if (elo < 2100) return 'Strong club player. Punishes most mistakes.'
  if (elo < 2500) return 'Expert. Few people beat this.'
  if (elo < 2900) return 'Master strength and beyond.'
  if (elo < ELO_MAX) return 'Stronger than almost any human.'
  return 'Stockfish with no limits at all.'
}

export function EloSlider({ value, onChange }: { value: number; onChange: (elo: number) => void }) {
  const id = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="font-semibold">
          Rating
        </label>
        <output htmlFor={id} className="text-3xl leading-none font-extrabold text-gold tabular-nums">
          {value}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={ELO_MIN}
        max={ELO_MAX}
        step={50}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={`${value}. ${level(value)}`}
        className="h-11 w-full accent-gold"
      />
      <p className="min-h-10 text-sm text-muted">{level(value)}</p>
    </div>
  )
}
