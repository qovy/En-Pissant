import { ImagePlus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { dropImages, getImage, putImages, shrink, useImages } from '../look/images'
import { cleanName, newId, setLook, themeOf, updateCloset, useCloset } from '../look/look'
import { dataUrl } from '../look/paint'
import { BACKGROUNDS, findTheme, THEMES, type ThemeSeed, type Tokens } from '../look/themes'
import { Button, Choices, field } from '../ui/ui'
import { IconButton, IMAGES } from './PiecesTab'
import { Colour, Part, PickFile, Slider, Tile } from './StylePage'

const Swatch = ({ t }: { t: Tokens }) => (
  <span className="flex items-center gap-1.5 p-2" style={{ background: t.ground }}>
    <span className="h-6 flex-1 rounded-md" style={{ background: t.raised }} />
    <span className="size-6 rounded-full" style={{ background: t.gold }} />
    <span className="size-3 rounded-full" style={{ background: t.ink }} />
  </span>
)

export function ThemeTab() {
  const { look, themes, pictures } = useCloset()
  useImages()
  const [say, setSay] = useState<string | null>(null)
  const { tokens } = themeOf(look)
  const seed: ThemeSeed = typeof look.theme === 'string' ? findTheme(look.theme)! : look.theme
  const own = typeof look.theme !== 'string'
  const [name, setName] = useState(own ? seed.name : 'My colours')
  const change = (c: Partial<ThemeSeed>) => setLook({ theme: { name: cleanName(name, 'My colours'), dark: seed.dark, base: seed.base, accent: seed.accent, ...c } })
  const backs = pictures.filter((p) => p.use === 'back')
  const add = async ([file]: File[]) => {
    try {
      const id = newId()
      const kept = await putImages({ [id]: await shrink(file, 'back') })
      updateCloset((c) => ({ ...c, pictures: [{ id, name: cleanName(file.name.replace(/\.\w+$/, ''), 'Picture'), use: 'back' }, ...c.pictures] }))
      setLook({ back: id })
      setSay(kept ? null : 'This browser cannot store pictures, so it lasts only until the app is closed.')
    } catch (e) {
      setSay((e as Error).message)
    }
  }
  return (
    <>
      {[true, false].map((dark) => (
        <Part key={String(dark)} title={dark ? 'Dark' : 'Light'}>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.filter((t) => t.dark === dark).map((t) => (
              <Tile key={t.id} name={t.name} picked={look.theme === t.id} onPick={() => setLook({ theme: t.id })}>
                <Swatch t={t.tokens} />
              </Tile>
            ))}
          </div>
        </Part>
      ))}
      <Part title="Your own colours" hint="Pick two. All the others are worked out so that text stays easy to read.">
        <div className="space-y-2">
          <Choices
            label="Kind"
            value={seed.dark ? 'dark' : 'light'}
            onChange={(v) => change({ dark: v === 'dark', base: v === 'dark' ? '#14161c' : '#f2f0ea' })}
            options={[
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
            ]}
          />
          <div className="grid grid-cols-2 gap-2">
            <Colour label="Background" value={own ? seed.base : tokens.ground} onChange={(base) => change({ base })} />
            <Colour label="Accent" value={own ? seed.accent : tokens.gold} onChange={(accent) => change({ accent })} />
          </div>
          {own && (
            <div className="flex gap-2">
              <input aria-label="Name of your colours" className={field} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
              <Button
                look="gold"
                onClick={() => {
                  const mine = { ...seed, name: cleanName(name, 'My colours') }
                  updateCloset((c) => ({ ...c, look: { ...c.look, theme: mine }, themes: [mine, ...c.themes.filter((t) => t.name !== mine.name)] }))
                }}
              >
                Save
              </Button>
            </div>
          )}
        </div>
        {!!themes.length && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {themes.map((t, i) => (
              <Tile
                key={i}
                name={t.name}
                picked={JSON.stringify(t) === JSON.stringify(look.theme)}
                onPick={() => (setLook({ theme: t }), setName(t.name))}
                more={
                  <span className="absolute top-0.5 right-0.5">
                    <IconButton label={`Delete ${t.name}`} Icon={Trash2} onClick={() => updateCloset((c) => ({ ...c, themes: c.themes.filter((_, j) => j !== i) }))} />
                  </span>
                }
              >
                <Swatch t={themeOf({ ...look, theme: t }).tokens} />
              </Tile>
            ))}
          </div>
        )}
      </Part>
      <Part title="Background">
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(BACKGROUNDS).map(([id, b]) => (
            <Tile key={id} name={b.name} picked={look.back === id} onPick={() => setLook({ back: id })}>
              <span className="block h-16" style={{ background: b.draw ? `${tokens.ground} url('${dataUrl(b.draw(tokens))}') 0 0 / 60px` : tokens.ground }} />
            </Tile>
          ))}
          {backs.map((p) => (
            <Tile
              key={p.id}
              name={p.name}
              picked={look.back === p.id}
              onPick={() => setLook({ back: p.id })}
              more={
                <span className="absolute top-1 right-1">
                  <IconButton
                    label={`Delete ${p.name}`}
                    Icon={Trash2}
                    onClick={() => {
                      if (look.back === p.id) setLook({ back: 'none' })
                      updateCloset((c) => ({ ...c, pictures: c.pictures.filter((x) => x.id !== p.id) }))
                      void dropImages(p.id)
                    }}
                  />
                </span>
              }
            >
              <span className="block h-16" style={{ background: getImage(p.id) ? `url('${getImage(p.id)}') center / cover` : tokens.raised }} />
            </Tile>
          ))}
          <PickFile accept={IMAGES} label="Upload a background" onFiles={(f) => void add(f)} className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-sm font-medium hover:bg-raised has-focus-visible:outline-3 has-focus-visible:outline-gold-lit">
            <ImagePlus size={20} /> Upload
          </PickFile>
        </div>
        {say && (
          <p role="status" className="mt-2">
            {say}
          </p>
        )}
        {backs.some((p) => p.id === look.back) && <Slider label="Cover it" value={look.dim} min={0} max={95} onChange={(dim) => setLook({ dim })} />}
      </Part>
    </>
  )
}
