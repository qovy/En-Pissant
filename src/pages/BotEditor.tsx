import { Dices } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '../bots/Avatar'
import { AGES, BACKDROPS, BEARDS, CLOTHES, EXTRAS, EYES, FACES, HAIR, HAIR_COLOURS, HATS, MOUTHS, NOSES, OUTFITS, SKINS, type AvatarSpec } from '../bots/portrait'
import { keepBot, NAME_MAX, randomAvatar, useMyBots } from '../bots/custom'
import { EloSlider } from '../bots/EloSlider'
import { OPENINGS } from '../bots/openings'
import { STYLE_INFO, STYLES, type Bot, type Style } from '../bots/types'
import { useLeaveGame } from '../game/LeaveGame'
import { go } from '../router'
import { Button, field } from '../ui/ui'
import { readPrefs, writePrefs } from './newGamePrefs'

const PARTS = [
  { key: 'face', label: 'Face', set: FACES },
  { key: 'age', label: 'Age', set: AGES },
  { key: 'hair', label: 'Hair', set: HAIR },
  { key: 'eyes', label: 'Eyes', set: EYES },
  { key: 'nose', label: 'Nose', set: NOSES },
  { key: 'mouth', label: 'Mouth', set: MOUTHS },
  { key: 'beard', label: 'Beard', set: BEARDS },
  { key: 'hat', label: 'Hat', set: HATS },
  { key: 'outfit', label: 'Clothes', set: OUTFITS },
  { key: 'extra', label: 'Extra', set: EXTRAS },
] as const

const talk = (c: number) =>
  c === 0 ? 'Never says a word' : c < 0.35 ? 'Quiet' : c < 0.7 ? 'Chatty now and then' : 'Comments on nearly everything'

export function BotEditor({ id }: { id: string | null }) {
  const mine = useMyBots()
  const existing = id ? mine.find((b) => b.id === id) : undefined
  // A fresh form for every bot, also when moving straight from one to another.
  return <Form key={existing?.id ?? 'new'} existing={existing} />
}

function Form({ existing }: { existing?: Bot }) {
  const [bot, setBot] = useState<Bot>(
    () =>
      existing ?? {
        id: crypto.randomUUID?.() ?? `bot-${Date.now()}`,
        name: '',
        avatar: randomAvatar(),
        elo: 1000,
        style: 'balanced',
        openings: [],
        chattiness: 0.5,
        about: '',
      },
  )
  const [tab, setTab] = useState<(typeof PARTS)[number]['key'] | 'colours'>('face')
  const [problem, setProblem] = useState<string | null>(null)
  const [leave, leaveDialog] = useLeaveGame('A game against this bot will replace it.')
  const set = (patch: Partial<Bot>) => setBot((b) => ({ ...b, ...patch }))
  const look = (patch: Partial<AvatarSpec>) => setBot((b) => ({ ...b, avatar: { ...b.avatar, ...patch } }))

  const keep = (): Bot | null => {
    const name = bot.name.trim()
    if (!name) {
      setProblem('Give your bot a name first.')
      document.getElementById('bot-name')?.focus()
      return null
    }
    const done = { ...bot, name }
    if (!keepBot(done)) {
      setProblem('Your device would not store this bot. Its storage may be full or blocked.')
      return null
    }
    return done
  }
  const saveAndPlay = () => {
    const done = keep()
    if (!done) return
    leave(() => {
      writePrefs({ ...readPrefs(), opponent: 'bot', botId: done.id })
      go('play')
    })
  }

  const swatches = (label: string, list: string[], key: 'skin' | 'hairColour' | 'colour' | 'backdrop') => (
    <div>
      <p className="mb-1 text-sm text-muted">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {list.map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={`${label} ${i + 1}`}
            aria-pressed={bot.avatar[key] === c}
            onClick={() => look({ [key]: c })}
            style={{ background: c }}
            className="size-11 rounded-xl border-2 border-line aria-pressed:border-gold aria-pressed:ring-3 aria-pressed:ring-gold/50"
          />
        ))}
      </div>
    </div>
  )
  const part = PARTS.find((p) => p.key === tab)

  return (
    <main className="mx-auto w-full max-w-3xl p-4 pb-0">
      <h1 className="mb-4 font-display text-3xl font-semibold">{existing ? `Edit ${existing.name}` : 'Create a bot'}</h1>

      <div className="grid gap-5 md:grid-cols-[15rem_1fr]">
        <div className="flex items-center gap-4 md:block">
          <Avatar spec={bot.avatar} className="w-32 shrink-0 md:w-full" />
          <div className="min-w-0 flex-1 space-y-2 md:mt-3">
            <label className="block" htmlFor="bot-name">
              <span className="mb-1 block font-semibold">Name</span>
              <input
                id="bot-name"
                value={bot.name}
                maxLength={NAME_MAX}
                autoComplete="off"
                onChange={(e) => (setProblem(null), set({ name: e.target.value }))}
                className={field}
              />
            </label>
            <Button className="w-full" onClick={() => set({ avatar: randomAvatar() })}>
              <Dices size={18} /> Surprise me
            </Button>
          </div>
        </div>

        <section className="min-w-0 rounded-2xl bg-panel p-3">
          <div className="mb-3 flex gap-1 overflow-x-auto [scrollbar-width:none]" role="tablist" aria-label="Avatar parts">
            {[...PARTS, { key: 'colours' as const, label: 'Colours' }].map((p) => (
              <button
                key={p.key}
                type="button"
                role="tab"
                aria-selected={tab === p.key}
                onClick={() => setTab(p.key)}
                className="min-h-11 shrink-0 rounded-xl px-3 font-semibold text-muted hover:text-ink aria-selected:bg-gold aria-selected:text-ground"
              >
                {p.label}
              </button>
            ))}
          </div>
          {part ? (
            <div className="grid max-h-96 grid-cols-4 gap-1.5 overflow-y-auto p-1 min-[480px]:grid-cols-5">
              {Object.entries(part.set).map(([key, p]) => (
                <button
                  key={key}
                  type="button"
                  aria-label={`${part.label}: ${p.name}`}
                  aria-pressed={bot.avatar[part.key] === key}
                  onClick={() => look({ [part.key]: key })}
                  className="rounded-[18%] aria-pressed:ring-3 aria-pressed:ring-gold"
                >
                  <Avatar spec={{ ...bot.avatar, [part.key]: key }} className="w-full" />
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {swatches('Skin', SKINS, 'skin')}
              {swatches('Hair colour', HAIR_COLOURS, 'hairColour')}
              {swatches('Clothes colour', CLOTHES, 'colour')}
              {swatches('Background', BACKDROPS, 'backdrop')}
            </div>
          )}
        </section>
      </div>

      <div className="mt-6 space-y-6">
        <EloSlider value={bot.elo} onChange={(elo) => set({ elo })} />

        <fieldset>
          <legend className="mb-2 font-semibold">Playing style</legend>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {STYLES.map((s: Style) => (
              <label
                key={s}
                className="block rounded-xl bg-panel px-4 py-2.5 has-checked:bg-gold has-checked:text-ground has-focus-visible:outline-3 has-focus-visible:outline-gold-lit"
              >
                <input type="radio" name="style" className="peer sr-only" checked={bot.style === s} onChange={() => set({ style: s })} />
                <span className="block font-semibold">{STYLE_INFO[s].name}</span>
                <span className="block text-sm opacity-80">{STYLE_INFO[s].about}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-semibold">Favourite openings</legend>
          <p className="mb-2 text-sm text-muted">Pick as many as you like, or none. The higher the rating, the further it remembers them.</p>
          {(['w', 'b'] as const).map((side) => (
            <div key={side} className="mb-3">
              <p className="mb-1 text-sm text-muted">{side === 'w' ? 'As White' : 'As Black'}</p>
              <div className="flex flex-wrap gap-1.5">
                {OPENINGS.filter((o) => o.side === side).map((o) => {
                  const on = bot.openings.includes(o.id)
                  return (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set({ openings: on ? bot.openings.filter((x) => x !== o.id) : [...bot.openings, o.id] })}
                      className="min-h-11 rounded-xl bg-raised px-3 text-sm font-medium hover:bg-line aria-pressed:bg-gold aria-pressed:text-ground"
                    >
                      {o.name}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </fieldset>

        <div>
          <label htmlFor="chattiness" className="font-semibold">
            Chattiness
          </label>
          <input
            id="chattiness"
            type="range"
            min={0}
            max={100}
            step={10}
            value={Math.round(bot.chattiness * 100)}
            aria-valuetext={talk(bot.chattiness)}
            onChange={(e) => set({ chattiness: Number(e.target.value) / 100 })}
            className="h-11 w-full accent-gold"
          />
          <p className="text-sm text-muted">{talk(bot.chattiness)}</p>
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 mt-6 bg-ground p-4">
        {problem && (
          <p role="alert" className="mb-2 font-medium text-danger">
            {problem}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button className="min-h-13" onClick={() => keep() && go('bots')}>
            Save
          </Button>
          <Button look="gold" className="min-h-13" onClick={saveAndPlay}>
            Save and play
          </Button>
        </div>
      </div>
      {leaveDialog}
    </main>
  )
}
