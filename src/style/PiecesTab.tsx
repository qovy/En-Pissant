import { ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { PIECE_NAME } from '../board/pieces'
import { colorName, type Color, type PieceSymbol } from '../core/types'
import { dropImages, getImage, putImages, shrink, useImages } from '../look/images'
import { newId, setLook, setOf, updateCloset, useCloset, type OwnSet } from '../look/look'
import { setPiece } from '../look/paint'
import { findSet, PIECE_CODES, SET_GROUPS, SETS, type PieceCode } from '../look/sets'
import { pieceFromName } from '../look/share'
import { Button, Choices, Dialog, field, Toggle } from '../ui/ui'
import { SetPicture } from './pictures'
import { Part, PickFile, Slider, Tile, useGradual } from './StylePage'

type Target = 'both' | 'w' | 'b' | 'one'
const what = (c: PieceCode) => `${colorName(c[0] as Color)} ${PIECE_NAME[c[1] as PieceSymbol]}`

export function PiecesTab() {
  const { look, sets } = useCloset()
  useImages()
  const [target, setTarget] = useState<Target>('both')
  const [one, setOne] = useState<PieceCode>('wn')
  const [editing, setEditing] = useState<string | null>(null)
  const [removing, setRemoving] = useState<OwnSet | null>(null)
  const shown = useGradual(SET_GROUPS.length)
  const mixed = Object.keys(look.mix).length

  const current = (id: string) =>
    target === 'one' ? setOf(look, one[0] as Color, one[1]) === id : target === 'both' ? look.white === id && look.black === id && !mixed : (target === 'w' ? look.white : look.black) === id
  const pick = (id: string) => {
    if (target === 'one') return setLook({ mix: { ...look.mix, [one]: id } })
    // A whole side is chosen, so single pieces of that side go back into line.
    const mix = Object.fromEntries(Object.entries(look.mix).filter(([k]) => target !== 'both' && k[0] !== target))
    setLook({ ...(target !== 'b' && { white: id }), ...(target !== 'w' && { black: id }), mix })
  }
  const create = () => {
    const id = newId()
    updateCloset((c) => ({ ...c, sets: [{ id, name: `My pieces ${c.sets.length + 1}` }, ...c.sets] }))
    setEditing(id)
  }
  const editedSet = sets.find((s) => s.id === editing)
  const sides: Color[] = target === 'w' ? ['w'] : target === 'b' ? ['b'] : target === 'one' ? [one[0] as Color] : ['w', 'b']

  return (
    <>
      <Choices
        label="Change"
        value={target}
        onChange={setTarget}
        options={[
          { value: 'both', label: 'All' },
          { value: 'w', label: 'White' },
          { value: 'b', label: 'Black' },
          { value: 'one', label: 'One piece' },
        ]}
      />
      {target === 'one' && (
        <div role="group" aria-label="Piece" className="grid grid-cols-6 gap-1 rounded-xl bg-[#c9a35a] p-1">
          {PIECE_CODES.map((c) => (
            <button key={c} type="button" aria-label={what(c)} aria-pressed={c === one} onClick={() => setOne(c)} className="rounded-lg aria-pressed:bg-[#fff6d8] aria-pressed:outline-3 aria-pressed:outline-[#17130b]">
              <img src={setPiece(setOf(look, c[0] as Color, c[1]), c[0] as Color, c[1] as PieceSymbol, c[0] === 'w' ? look.tintWhite : look.tintBlack)} alt="" className="aspect-square w-full object-contain" />
            </button>
          ))}
        </div>
      )}
      {!!mixed && (
        <Button className="w-full" onClick={() => setLook({ mix: {} })}>
          <X size={18} /> Stop mixing single pieces
        </Button>
      )}

      <Part title="Size and colour" hint="Your own colours work with every built-in set.">
        <Slider label="Size" value={look.size} min={70} max={115} onChange={(size) => setLook({ size })} />
        {(['w', 'b'] as const).map((side) => {
          const key = side === 'w' ? 'tintWhite' : 'tintBlack'
          const usual = (findSet(side === 'w' ? look.white : look.black) ?? SETS[0])[side].fill
          return (
            <div key={side} className="flex items-center gap-3">
              <div className="flex-1">
                <Toggle label={`Own colour for ${colorName(side)}`} checked={!!look[key]} onChange={(on) => setLook({ [key]: on ? usual : '' })} />
              </div>
              {look[key] && <input type="color" aria-label={`Colour for ${colorName(side)}`} value={look[key]} onChange={(e) => setLook({ [key]: e.target.value })} className="size-11 cursor-pointer rounded-lg border border-line bg-transparent p-0.5" />}
            </div>
          )
        })}
      </Part>

      <Part title="My pieces" hint="Use your own pictures. They stay on this device.">
        <div className="grid grid-cols-2 gap-2">
          {sets.map((s) => (
            <Tile
              key={s.id}
              name={s.name}
              picked={current(s.id)}
              onPick={() => pick(s.id)}
              more={
                <span className="absolute top-1 right-1 flex gap-1">
                  <IconButton label={`Edit ${s.name}`} onClick={() => setEditing(s.id)} Icon={Pencil} />
                  <IconButton label={`Delete ${s.name}`} onClick={() => setRemoving(s)} Icon={Trash2} />
                </span>
              }
            >
              <SetPicture id={s.id} sides={sides} />
            </Tile>
          ))}
          <button type="button" onClick={create} className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line font-medium hover:bg-raised">
            <Plus size={22} /> New set
          </button>
        </div>
      </Part>

      {SET_GROUPS.slice(0, shown).map((g) => (
        <Part key={g} title={g}>
          <div className="grid grid-cols-2 gap-2">
            {SETS.filter((s) => s.group === g).map((s) => (
              <Tile key={s.id} name={s.name} picked={current(s.id)} onPick={() => pick(s.id)}>
                <SetPicture id={s.id} sides={sides} />
              </Tile>
            ))}
          </div>
        </Part>
      ))}

      <Dialog open={!!editedSet} wide title="My pieces" onClose={() => setEditing(null)}>
        {editedSet && (
          <SetEditor
            set={editedSet}
            onUse={() => {
              setLook({ white: editedSet.id, black: editedSet.id, mix: {}, tintWhite: '', tintBlack: '' })
              setEditing(null)
            }}
          />
        )}
      </Dialog>
      <Dialog open={!!removing} title={`Delete ${removing?.name}?`} onClose={() => setRemoving(null)}>
        <p className="mb-4">Its pictures will be gone. Styles that use it will show the House pieces instead.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setRemoving(null)}>Keep it</Button>
          <Button
            look="danger"
            onClick={() => {
              updateCloset((c) => ({ ...c, sets: c.sets.filter((s) => s.id !== removing!.id) }))
              void dropImages(removing!.id)
              setRemoving(null)
            }}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    </>
  )
}

export function IconButton({ label, onClick, Icon }: { label: string; onClick: () => void; Icon: typeof Trash2 }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid size-9 place-items-center rounded-lg bg-ground/85 text-ink hover:bg-ground">
      <Icon size={17} />
    </button>
  )
}

const IMAGES = 'image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/avif'
export { IMAGES }

function SetEditor({ set, onUse }: { set: OwnSet; onUse: () => void }) {
  const [say, setSay] = useState<string | null>(null)
  useImages()
  const add = async (files: [string, File][]) => {
    const all: Record<string, string> = {}
    const bad: string[] = []
    for (const [code, file] of files)
      try {
        all[`${set.id}/${code}`] = await shrink(file, 'piece')
      } catch {
        bad.push(file.name)
      }
    const kept = !Object.keys(all).length || (await putImages(all))
    setSay(bad.length ? `Could not open ${bad.join(', ')}.` : kept ? null : 'This browser cannot store pictures, so they last only until the app is closed.')
  }
  const addMany = (files: File[]) => {
    const known = files.flatMap((f): [string, File][] => {
      const code = pieceFromName(f.name)
      return code ? [[code, f]] : []
    })
    if (known.length) void add(known)
    else setSay('No piece names found. Use names like wK.png or black-knight.svg, or tap the squares below.')
  }
  const missing = PIECE_CODES.filter((c) => !getImage(`${set.id}/${c}`)).length
  return (
    <div className="space-y-4">
      <input
        aria-label="Name"
        className={field}
        maxLength={40}
        value={set.name}
        onChange={(e) => updateCloset((c) => ({ ...c, sets: c.sets.map((s) => (s.id === set.id ? { ...s, name: e.target.value } : s)) }))}
      />
      <PickFile accept={IMAGES} many label="Add many pictures at once" onFiles={addMany} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-raised px-4 font-semibold hover:bg-line has-focus-visible:outline-3 has-focus-visible:outline-gold-lit">
        <ImagePlus size={20} /> Add many at once
      </PickFile>
      <div className="grid grid-cols-6 gap-1">
        {PIECE_CODES.map((c) => {
          const src = getImage(`${set.id}/${c}`)
          return (
            <PickFile
              key={c}
              accept={IMAGES}
              label={`Picture for the ${what(c)}`}
              onFiles={([f]) => void add([[c, f]])}
              className="relative block aspect-square rounded-lg bg-[#c9a35a] p-1 hover:brightness-110 has-focus-visible:outline-3 has-focus-visible:outline-gold-lit"
            >
              <img src={src ?? setPiece('house', c[0] as Color, c[1] as PieceSymbol)} alt="" className={`size-full object-contain ${src ? '' : 'opacity-30'}`} />
              {!src && <Plus size={18} className="absolute inset-0 m-auto text-[#17130b]" />}
            </PickFile>
          )
        })}
      </div>
      <p className="min-h-10 text-sm text-muted" aria-live="polite">
        {say ?? (missing ? `Tap a square to pick a picture. ${missing === 12 ? 'Pieces' : `The ${missing} pieces`} without one use the House set. See-through PNG or SVG pictures look best.` : 'All twelve are there.')}
      </p>
      <Button look="gold" className="w-full" disabled={missing === 12} onClick={onUse}>
        Play with these
      </Button>
    </div>
  )
}
