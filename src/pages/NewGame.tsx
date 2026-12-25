import { X } from 'lucide-react'
import { useState } from 'react'
import { Board } from '../board/Board'
import { Avatar } from '../bots/Avatar'
import { findBot, sparringPartner } from '../bots/custom'
import { EloSlider } from '../bots/EloSlider'
import { ROSTER } from '../bots/roster'
import { STYLE_INFO } from '../bots/types'
import { COACHES, coachBot, coachInfo, HELP, HELP_INFO } from '../coach/coaches'
import { Layout } from '../game/Layout'
import { session } from '../game/session'
import { DEFAULT_POSITION } from '../core/rules'
import { describe, LIMITS, PRESETS, speedOf, type TimeControl } from '../core/timeControl'
import { Art } from '../ui/Art'
import { usePieces } from '../look/paint'
import type { Color } from '../core/types'
import { Button, Choices, field } from '../ui/ui'
import { readPrefs, writePrefs, type Prefs } from './newGamePrefs'
import { startPosition } from './startPosition'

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

/** The king of the side you will play. */
function King({ of, half }: { of: Color; half?: boolean }) {
  const piece = usePieces()
  return <img src={piece(of, 'k')} alt="" className={`size-11 ${half ? '-mt-12.5 [clip-path:inset(0_0_0_50%)]' : ''}`} />
}

export function NewGame() {
  const [prefs, setPrefs] = useState<Prefs>(readPrefs)
  const [names, setNames] = useState({ w: '', b: '' })
  const [custom, setCustom] = useState(() => startPosition.get())
  const set = (patch: Partial<Prefs>) =>
    setPrefs((p) => {
      const next = { ...p, ...patch }
      writePrefs(next)
      return next
    })

  const { opponent, botId, elo, coachId, coachElo, help, color, time, minutes, increment } = prefs
  // The chosen bot may have been deleted since.
  const bot = findBot(botId) ?? ROSTER[0]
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
      opponent:
        opponent === 'local' ? 'local' : opponent === 'bot' ? bot : opponent === 'coach' ? coachBot(coachId, coachElo) : sparringPartner(elo),
      coach: opponent === 'coach' ? { id: coachInfo(coachId).id, help } : undefined,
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
        // On phones the choices come first. The board only shows when it says something new.
        <div className={custom ? '' : 'max-wide:hidden wide:pt-6'}>
          <Board fen={custom ?? DEFAULT_POSITION} orientation={color === 'b' && opponent !== 'local' ? 'b' : 'w'} />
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
            <h1 className="flex items-center gap-3 font-display text-3xl leading-none font-semibold">
              <Art name="play" className="size-9" /> New game
            </h1>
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
              tall
              value={opponent}
              onChange={(v) => set({ opponent: v })}
              options={[
                { value: 'local', label: <><Art name="you" className="size-9" />Friend here</> },
                { value: 'bot', label: <><Art name="bots" className="size-9" />Bot</> },
                { value: 'rating', label: <><Art name="games" className="size-9" />Any rating</> },
                { value: 'coach', label: <><Art name="learn" className="size-9" />Coach</> },
              ]}
            />
            {opponent === 'bot' && (
              <a
                href="#/bots"
                className="flex items-center gap-3 rounded-2xl bg-raised p-2 pr-4 hover:bg-line"
                aria-label={`${bot.name}, ${bot.elo}. Choose another bot`}
              >
                <Avatar spec={bot.avatar} className="w-18 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{bot.name}</span>
                  <span className="block text-sm text-muted">
                    <b className="text-gold tabular-nums">{bot.elo}</b> {STYLE_INFO[bot.style].name}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-gold">Change</span>
              </a>
            )}
            {opponent === 'coach' && (
              <>
                <fieldset>
                  <legend className="mb-2 font-semibold">Your coach</legend>
                  <div className="grid grid-cols-4 gap-1.5">
                    {COACHES.map((c) => (
                      <label
                        key={c.id}
                        className="flex flex-col items-center rounded-2xl bg-raised p-1.5 text-center text-xs leading-tight font-semibold hover:bg-line has-checked:bg-gold has-checked:text-ground has-focus-visible:outline-3 has-focus-visible:outline-gold-lit"
                      >
                        <input
                          type="radio"
                          name="coach"
                          className="sr-only"
                          checked={coachInfo(coachId).id === c.id}
                          onChange={() => set({ coachId: c.id })}
                        />
                        <Avatar spec={c.avatar} className="mb-1 w-full" />
                        {c.name}
                      </label>
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-muted">{coachInfo(coachId).about}</p>
                </fieldset>
                <div>
                  <Choices
                    label="How much help"
                    value={help}
                    onChange={(v) => set({ help: v })}
                    options={HELP.map((h) => ({ value: h, label: HELP_INFO[h].name }))}
                  />
                  <p className="mt-2 text-sm text-muted">{HELP_INFO[help].about}</p>
                </div>
                <EloSlider value={coachElo} onChange={(v) => set({ coachElo: v })} />
              </>
            )}
            {opponent === 'rating' && <EloSlider value={elo} onChange={(v) => set({ elo: v })} />}
            {opponent !== 'local' ? (
              <Choices
                label="You play"
                tall
                value={color}
                onChange={(v) => set({ color: v })}
                options={[
                  { value: 'w', label: <><King of="w" />White</> },
                  { value: 'random', label: <><King of="w" /><King of="b" half />Random</> },
                  { value: 'b', label: <><King of="b" />Black</> },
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
            {(opponent === 'bot' || opponent === 'rating') && (
              <p className="mt-2 text-center text-sm text-muted">{custom ? 'Not rated, because it starts from your position' : 'Rated, unless you take a move back'}</p>
            )}
          </div>
        </form>
      }
    />
  )
}
