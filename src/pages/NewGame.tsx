import { X } from 'lucide-react'
import { useState } from 'react'
import { Board } from '../board/Board'
import { Layout } from '../game/Layout'
import { session, type NewGame as Setup } from '../game/session'
import { DEFAULT_POSITION } from '../core/rules'
import { describe, LIMITS, PRESETS, speedOf, type TimeControl } from '../core/timeControl'
import type { Color } from '../core/types'
import { load, save } from '../storage/local'
import { Button, Choices, field } from '../ui/ui'
import { startPosition } from './startPosition'

interface Prefs {
  opponent: Setup['opponent']
  color: Color | 'random'
  time: string
  minutes: string
  increment: string
}
const DEFAULTS: Prefs = { opponent: 'local', color: 'w', time: '600+0', minutes: '15', increment: '10' }

/** Accepts 0.5 or 0,5. Returns null when the numbers are outside the allowed range. */
function customTime(minutes: string, increment: string): TimeControl {
  const m = Number(minutes.replace(',', '.'))
  const inc = Number(increment || '0')
  const baseSec = Math.round(m * 60)
  const ok =
    minutes.trim() !== '' &&
    baseSec >= LIMITS.minBase &&
    baseSec <= LIMITS.maxBase &&
    Number.isInteger(inc) &&
    inc >= 0 &&
    inc <= LIMITS.maxInc
  return ok ? { baseSec, incSec: inc } : null
}

export function NewGame() {
  const [prefs, setPrefs] = useState<Prefs>(() => ({ ...DEFAULTS, ...load<Partial<Prefs>>('new-game') }))
  const [names, setNames] = useState({ w: '', b: '' })
  const [custom, setCustom] = useState(() => startPosition.get())
  const set = (patch: Partial<Prefs>) =>
    setPrefs((p) => {
      const next = { ...p, ...patch }
      save('new-game', next)
      return next
    })

  const { opponent, color, time, minutes, increment } = prefs
  const typed = customTime(minutes, increment)
  const invalid = time === 'custom' && !typed
  const timeControl: TimeControl =
    time === 'none'
      ? null
      : time === 'custom'
        ? typed
        : ((([baseSec, incSec]) => ({ baseSec, incSec }))(time.split('+').map(Number)) as TimeControl)

  const start = () => {
    if (invalid) return
    startPosition.clear()
    session.start({
      opponent,
      color: color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color,
      names,
      timeControl,
      startFen: custom ?? undefined,
    })
  }

  const pill = (value: string, label: string) => (
    <button
      key={value}
      type="button"
      aria-pressed={time === value}
      onClick={() => set({ time: value })}
      className="min-h-11 rounded-xl bg-raised px-2 font-semibold tabular-nums hover:bg-line aria-pressed:bg-gold aria-pressed:text-ground"
    >
      {label}
    </button>
  )

  return (
    <Layout
      board={
        // On phones, show just the near half of the board so the choices fit on screen.
        <div className={custom ? '' : 'relative aspect-[8/3] overflow-hidden rounded-md wide:aspect-auto wide:overflow-visible wide:pt-6'}>
          <div className={custom ? '' : 'absolute inset-x-0 bottom-0 wide:static'}>
          <Board fen={custom ?? DEFAULT_POSITION} orientation={color === 'b' && opponent === 'computer' ? 'b' : 'w'} />
          </div>
        </div>
      }
      panel={
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            start()
          }}
        >
          <div className="space-y-5 p-4 wide:flex-1 wide:overflow-y-auto">
            <h1 className="font-display text-3xl leading-none font-semibold">New game</h1>
            {custom && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-raised py-1 pr-1 pl-3 text-sm">
                Starting from your imported position
                <button
                  type="button"
                  aria-label="Use the normal starting position instead"
                  className="grid size-11 place-items-center rounded-lg hover:bg-line"
                  onClick={() => (startPosition.clear(), setCustom(null))}
                >
                  <X size={18} />
                </button>
              </div>
            )}
            <Choices
              label="Opponent"
              value={opponent}
              onChange={(v) => set({ opponent: v })}
              options={[
                { value: 'local', label: 'Friend, same device' },
                { value: 'computer', label: 'Stockfish (1320)' },
              ]}
            />
            {opponent === 'computer' ? (
              <Choices
                label="You play"
                value={color}
                onChange={(v) => set({ color: v })}
                options={[
                  { value: 'w', label: 'White' },
                  { value: 'random', label: 'Random' },
                  { value: 'b', label: 'Black' },
                ]}
              />
            ) : (
              <fieldset>
                <legend className="mb-2 font-semibold">Names (optional)</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(['w', 'b'] as const).map((c) => (
                    <input
                      key={c}
                      aria-label={c === 'w' ? 'Name of the White player' : 'Name of the Black player'}
                      placeholder={c === 'w' ? 'White' : 'Black'}
                      maxLength={24}
                      autoComplete="off"
                      value={names[c]}
                      onChange={(e) => setNames({ ...names, [c]: e.target.value })}
                      className={field}
                    />
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset>
              <legend className="mb-2 font-semibold">Time for each player</legend>
              <div className="space-y-2">
                {PRESETS.map(({ speed, label, options }) => (
                  <div key={speed} className="grid grid-cols-[4.75rem_repeat(3,1fr)] items-center gap-1.5">
                    <span className="text-sm text-muted">{label}</span>
                    {options.map(([baseSec, incSec]) => pill(`${baseSec}+${incSec}`, describe({ baseSec, incSec })))}
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {pill('none', 'No clock')}
                  {pill('custom', 'Custom')}
                </div>
                {time === 'custom' && (
                  <div className="rounded-xl bg-raised p-3">
                    <div className="grid grid-cols-2 gap-3">
                      <label className="text-sm">
                        <span className="mb-1 block">Minutes each</span>
                        <input
                          inputMode="decimal"
                          value={minutes}
                          onChange={(e) => set({ minutes: e.target.value })}
                          className={field}
                          aria-invalid={invalid}
                        />
                      </label>
                      <label className="text-sm">
                        <span className="mb-1 block">Extra seconds per move</span>
                        <input
                          inputMode="numeric"
                          value={increment}
                          onChange={(e) => set({ increment: e.target.value })}
                          className={field}
                          aria-invalid={invalid}
                        />
                      </label>
                    </div>
                    <p className={`mt-2 text-sm ${invalid ? 'text-danger' : 'text-muted'}`} role={invalid ? 'alert' : undefined}>
                      {invalid
                        ? 'Use 10 seconds to 180 minutes (0.5 is 30 seconds), and 0 to 180 extra seconds.'
                        : `Counts as ${speedOf(typed)}.`}
                    </p>
                  </div>
                )}
              </div>
            </fieldset>
          </div>
          <div className="sticky bottom-0 bg-ground p-3 wide:static wide:bg-transparent">
            <Button type="submit" look="gold" disabled={invalid} className="min-h-14 w-full font-display text-xl">
              Start game
            </Button>
          </div>
        </form>
      }
    />
  )
}
