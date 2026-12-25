import { useState } from 'react'
import { Avatar } from './Avatar'
import { AGES, BACKDROPS, BEARDS, CLOTHES, EXTRAS, EYES, FACES, HAIR, HAIR_COLOURS, HATS, MOUTHS, NOSES, OUTFITS, SKINS, type AvatarSpec } from './portrait'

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

/** Every part of a portrait, to put together a face. */
export function FacePicker({ value, onChange }: { value: AvatarSpec; onChange: (v: AvatarSpec) => void }) {
  const [tab, setTab] = useState<(typeof PARTS)[number]['key'] | 'colours'>('face')
  const look = (patch: Partial<AvatarSpec>) => onChange({ ...value, ...patch })
  const swatches = (label: string, list: string[], key: 'skin' | 'hairColour' | 'colour' | 'backdrop') => (
    <div>
      <p className="mb-1 text-sm text-muted">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {list.map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={`${label} ${i + 1}`}
            aria-pressed={value[key] === c}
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
              aria-pressed={value[part.key] === key}
              onClick={() => look({ [part.key]: key })}
              className="rounded-[18%] aria-pressed:ring-3 aria-pressed:ring-gold"
            >
              <Avatar spec={{ ...value, [part.key]: key }} className="w-full" />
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
  )
}
