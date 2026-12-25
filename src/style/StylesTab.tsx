import { Copy, Dices, Download, RotateCcw, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import { BOARDS } from '../look/boards'
import { putImages } from '../look/images'
import { CAPTURES, cleanName, DEFAULT, MATES, MOVES, newId, setLook, SOUNDS, updateCloset, useCloset, type Look, type Preset } from '../look/look'
import { READY } from '../look/ready'
import { SETS } from '../look/sets'
import { fromCode, fromFile, ownParts, toCode, toFile, type Shared } from '../look/share'
import { BACKGROUNDS, THEMES } from '../look/themes'
import { saveFile } from '../storage/saveFile'
import { Button, Dialog, field } from '../ui/ui'
import { IconButton } from './PiecesTab'
import { LookPicture } from './pictures'
import { Part, PickFile, Tile } from './StylePage'

const same = (a: Look, b: Look) => JSON.stringify(a) === JSON.stringify(b)
const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]

/** Personal comfort is not part of a surprise. */
const surprise = (look: Look): Partial<Look> => {
  const set = any(SETS).id
  return { white: set, black: set, mix: {}, tintWhite: '', tintBlack: '', board: any(BOARDS).id, theme: any(THEMES.filter((t) => t.dark === (typeof look.theme === 'string' ? THEMES.find((x) => x.id === look.theme)!.dark : look.theme.dark))).id, back: any(keys(BACKGROUNDS)) as string, move: any(keys(MOVES).filter((m) => m !== 'jump')), capture: any(keys(CAPTURES)), mate: any(keys(MATES)), sounds: any(keys(SOUNDS)) }
}

export function StylesTab() {
  const { look, presets, sets } = useCloset()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [say, setSay] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Preset | null>(null)
  const [copied, setCopied] = useState(false)
  const current = presets.find((p) => same(p.look, look))
  const title = current?.name ?? READY.find((r) => same(r.look, look))?.name ?? 'My style'
  const mine = toCode(look, title)

  const keep = (s: Shared) => updateCloset((c) => ({ ...c, presets: [{ id: newId(), name: s.name, look: s.look }, ...c.presets] }))
  const save = () => {
    const n = cleanName(name, `Style ${presets.length + 1}`)
    keep({ name: n, look })
    setName('')
  }
  const load = (text: string) => {
    const s = fromCode(text)
    if (!s) return setSay('That is not a style code. It starts with EP1-.')
    setLook(s.look)
    keep(s)
    setCode('')
    setSay(`“${s.name}” is on, and saved to your styles.`)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(mine)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setSay('The browser did not allow copying. Select the code and copy it yourself.')
    }
  }
  const download = async () => {
    const data = toFile(look, title, Object.fromEntries(sets.map((s) => [s.id, s.name])))
    const filename = `${title.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'style'}.enpissant.json`
    if (await saveFile(filename, data)) return
    setSay('No file was saved. If you did not cancel it yourself, use the code instead.')
  }
  const open = async ([file]: File[]) => {
    const s = file.size < 80_000_000 ? fromFile(await file.text()) : null
    if (!s) return setSay('That file is not an En Pissant style.')
    const kept = await putImages(s.images)
    updateCloset((c) => ({ ...c, sets: [...s.sets, ...c.sets], pictures: [...s.pictures, ...c.pictures] }))
    setLook(s.look)
    keep(s)
    setSay(kept ? `“${s.name}” is on, and saved to your styles.` : `“${s.name}” is on, but this browser cannot store its pictures.`)
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Button look="gold" className="min-h-13" onClick={() => setLook(surprise(look))}>
          <Dices size={20} /> Surprise me
        </Button>
        <Button className="min-h-13" disabled={same(look, DEFAULT)} onClick={() => setLook(DEFAULT)}>
          <RotateCcw size={18} /> Start over
        </Button>
      </div>
      <Part title="My styles" hint="Save as many as you like. A style holds everything in these six tabs.">
        <form
          className="mb-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <input aria-label="Name for this style" placeholder="Name for this style" className={field} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" look="gold">
            Save
          </Button>
        </form>
        <div className="grid grid-cols-2 gap-2" data-testid="my-styles">
          {presets.map((p) => (
            <Tile
              key={p.id}
              name={p.name}
              picked={p === current}
              onPick={() => setLook(p.look)}
              more={
                <span className="absolute top-1 right-1">
                  <IconButton label={`Delete ${p.name}`} Icon={Trash2} onClick={() => setRemoving(p)} />
                </span>
              }
            >
              <LookPicture look={p.look} />
            </Tile>
          ))}
        </div>
      </Part>
      <Part title="Ready-made">
        <div className="grid grid-cols-2 gap-2">
          {READY.map((r) => (
            <Tile key={r.id} name={r.name} picked={same(r.look, look)} onPick={() => setLook(r.look)}>
              <LookPicture look={r.look} />
            </Tile>
          ))}
        </div>
      </Part>
      <Part title="Share">
        <div className="space-y-2">
          <div className="flex gap-2">
            <input readOnly aria-label="Code for this style" data-testid="code" className={`${field} font-mono`} value={mine} onFocus={(e) => e.target.select()} />
            <Button look="gold" onClick={() => void copy()}>
              <Copy size={18} /> {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          {!!ownParts(look).length && <p className="text-sm text-muted">Pictures you uploaded do not fit in a code. Save a file to share those too.</p>}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              load(code)
            }}
          >
            <input aria-label="Paste a code" placeholder="Paste a code" className={`${field} font-mono`} value={code} onChange={(e) => setCode(e.target.value)} />
            <Button type="submit" className="shrink-0 whitespace-nowrap" disabled={!code.trim()}>
              Use it
            </Button>
          </form>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => void download()}>
              <Download size={18} /> Save as file
            </Button>
            <PickFile accept=".json,application/json" label="Open a style file" onFiles={(f) => void open(f)}>
              <Upload size={18} /> Open file
            </PickFile>
          </div>
          <p role="status" className="min-h-5">
            {say}
          </p>
        </div>
      </Part>
      <Dialog open={!!removing} title={`Delete ${removing?.name}?`} onClose={() => setRemoving(null)}>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setRemoving(null)}>Keep it</Button>
          <Button look="danger" onClick={() => (updateCloset((c) => ({ ...c, presets: c.presets.filter((p) => p.id !== removing!.id) })), setRemoving(null))}>
            Delete
          </Button>
        </div>
      </Dialog>
    </>
  )
}
