import { ImagePlus, Pencil, Save, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { BOARD_GROUPS, BOARDS, boardStyle, type BoardStyle } from '../look/boards'
import { putImages, shrink, useImages } from '../look/images'
import { boardOf, cleanName, COORDS, newId, readBoard, setLook, updateCloset, useCloset } from '../look/look'
import { squaresCss, troubleWith } from '../look/paint'
import { TEXTURE_IDS, TEXTURE_NAMES } from '../look/textures'
import { setSetting, useSettings } from '../storage/settings'
import { Button, field, Toggle } from '../ui/ui'
import { BoardPicture } from './pictures'
import { IconButton, IMAGES } from './PiecesTab'
import { Chips, Colour, Part, PickFile, Slider, Tile, useGradual } from './StylePage'

const same = (a: unknown, b: BoardStyle) => typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b)

export function BoardTab() {
  const { look, boards } = useCloset()
  const settings = useSettings()
  useImages()
  const shown = useGradual(BOARD_GROUPS.length)
  const [editing, setEditing] = useState(false)
  if (editing) return <Editor onClose={() => setEditing(false)} />
  return (
    <>
      {settings.safeColours && (
        <div className="rounded-xl bg-raised p-3">
          <p className="mb-2">The colourblind-safe board is on, so other boards do not show.</p>
          <Button look="gold" onClick={() => setSetting('safeColours', false)}>
            Turn it off
          </Button>
        </div>
      )}
      <Button look="gold" className="min-h-13 w-full text-lg" onClick={() => setEditing(true)}>
        <Pencil size={20} /> Edit this board
      </Button>
      <Part title="Letters and numbers">
        <Toggle label="Show them" checked={settings.coordinates} onChange={(v) => setSetting('coordinates', v)} />
        {settings.coordinates && <Chips label="Where the letters and numbers are" options={COORDS} value={look.coords} onPick={(coords) => setLook({ coords })} />}
      </Part>
      {!!boards.length && (
        <Part title="My boards">
          <div className="grid grid-cols-2 gap-2">
            {boards.map((b, i) => (
              <Tile
                key={i}
                name={b.name}
                picked={same(look.board, b)}
                onPick={() => setLook({ board: b })}
                more={
                  <span className="absolute top-1 right-1">
                    <IconButton label={`Delete ${b.name}`} Icon={Trash2} onClick={() => updateCloset((c) => ({ ...c, boards: c.boards.filter((_, j) => j !== i) }))} />
                  </span>
                }
              >
                <BoardPicture style={b} />
              </Tile>
            ))}
          </div>
        </Part>
      )}
      {BOARD_GROUPS.slice(0, shown).map((g) => (
        <Part key={g} title={g}>
          <div className="grid grid-cols-3 gap-2">
            {BOARDS.filter((b) => b.group === g).map((b) => (
              <Tile key={b.id} name={b.name} picked={look.board === b.id} onPick={() => setLook({ board: b.id })}>
                <BoardPicture style={b} />
              </Tile>
            ))}
          </div>
        </Part>
      ))}
    </>
  )
}

function Editor({ onClose }: { onClose: () => void }) {
  const { look } = useCloset()
  const settings = useSettings()
  const b = boardOf(look)
  const [name, setName] = useState(typeof look.board === 'string' ? `My ${b.name}` : b.name)
  const [say, setSay] = useState<string | null>(null)
  const change = (c: Partial<BoardStyle>) => {
    setSay(null)
    setLook({ board: readBoard({ ...b, name: cleanName(name, 'My board'), ...c }) })
  }
  const upload = (part: 'photo' | 'photoLight' | 'photoDark', shape: 'board' | 'square') => async (files: File[]) => {
    try {
      const id = newId()
      const kept = await putImages({ [id]: await shrink(files[0], shape) })
      updateCloset((c) => ({ ...c, pictures: [{ id, name: cleanName(files[0].name, 'Picture'), use: 'board' }, ...c.pictures] }))
      change({ [part]: id })
      if (!kept) setSay('This browser cannot store pictures, so it lasts only until the app is closed.')
    } catch (e) {
      setSay((e as Error).message)
    }
  }
  const save = () => {
    const board = readBoard({ ...b, name: cleanName(name, 'My board') })
    // The same name replaces the earlier version.
    updateCloset((c) => ({ ...c, look: { ...c.look, board }, boards: [board, ...c.boards.filter((x) => x.name !== board.name)] }))
    onClose()
  }
  const trouble = troubleWith(b)
  const colour = (key: 'light' | 'dark' | 'last' | 'picked' | 'pre' | 'hint' | 'check' | 'arrow' | 'arrow2' | 'arrow3' | 'frame' | 'onLight' | 'onDark', label: string) => <Colour label={label} value={b[key]} onChange={(v) => change({ [key]: v })} />
  const photos = b.photo || b.photoLight || b.photoDark
  return (
    <div className="space-y-5" data-testid="board-editor">
      <div className="flex gap-2">
        <input aria-label="Name of the board" className={field} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        <Button look="gold" onClick={save}>
          <Save size={18} /> Save
        </Button>
        <button type="button" aria-label="Close the editor" onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-xl bg-raised hover:bg-line">
          <X size={20} />
        </button>
      </div>
      {settings.safeColours && <p className="rounded-xl bg-raised p-3">The colourblind-safe board is on, so your changes will not show until you turn it off in the settings.</p>}
      {(say ?? trouble) && (
        <p role="status" className="rounded-xl bg-raised p-3">
          {say ?? trouble}
        </p>
      )}
      <Part title="Squares">
        <div className="grid grid-cols-2 gap-2">
          {colour('light', 'Light squares')}
          {colour('dark', 'Dark squares')}
        </div>
        <Button className="mt-2 w-full" onClick={() => change({ ...boardStyle(b.name, b.light, b.dark, b.texture, b.strength), frame: b.frame, frameWidth: b.frameWidth, round: b.round })}>
          Match all other colours to these
        </Button>
      </Part>
      <Part title="Texture">
        <div className="grid grid-cols-4 gap-1.5">
          {TEXTURE_IDS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={b.texture === t}
              onClick={() => change({ texture: t, strength: b.strength || 0.5 })}
              className="overflow-hidden rounded-lg border-2 border-transparent bg-raised text-xs font-medium aria-pressed:border-gold"
            >
              <span className="block aspect-square" style={squaresCss({ ...b, texture: t, strength: Math.max(b.strength, 0.4), photo: undefined, photoLight: undefined, photoDark: undefined }, 2)} />
              <span className="block truncate px-1 py-1">{TEXTURE_NAMES[t]}</span>
            </button>
          ))}
        </div>
        {b.texture !== 'none' && <Slider label="Strength" value={Math.round(b.strength * 100)} min={0} max={100} onChange={(v) => change({ strength: v / 100 })} />}
      </Part>
      <Part title="Your own pictures" hint="One for the whole board, or one for each kind of square.">
        <div className="grid grid-cols-3 gap-2 text-sm">
          {(
            [
              ['photo', 'Whole board', 'board'],
              ['photoLight', 'Light squares', 'square'],
              ['photoDark', 'Dark squares', 'square'],
            ] as const
          ).map(([part, label, shape]) => (
            <PickFile
              key={part}
              accept={IMAGES}
              label={`Picture for: ${label}`}
              onFiles={(f) => void upload(part, shape)(f)}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl p-1 text-center font-medium has-focus-visible:outline-3 has-focus-visible:outline-gold-lit ${b[part] ? 'bg-main text-on-main' : 'bg-raised hover:bg-line'}`}
            >
              <ImagePlus size={20} />
              {label}
            </PickFile>
          ))}
        </div>
        {photos && (
          <Button className="mt-2 w-full" onClick={() => change({ photo: undefined, photoLight: undefined, photoDark: undefined })}>
            <X size={18} /> Without pictures
          </Button>
        )}
      </Part>
      <Part title="Frame and corners">
        <Slider label="Frame" value={b.frameWidth} min={0} max={6} step={0.5} show={(v) => (v ? String(v) : 'None')} onChange={(frameWidth) => change({ frameWidth })} />
        <Slider label="Round corners" value={b.round} min={0} max={28} show={String} onChange={(round) => change({ round })} />
        {colour('frame', 'Frame colour')}
      </Part>
      <Part title="Highlights">
        <div className="grid grid-cols-2 gap-2">
          {colour('last', 'Last move')}
          {colour('picked', 'Piece in hand')}
          {colour('hint', 'Legal moves')}
          {colour('pre', 'Premoves')}
          {colour('check', 'Check')}
        </div>
      </Part>
      <Part title="Arrows and marks" hint="Draw with the right mouse button. Hold Shift or Alt for the other two.">
        <div className="grid grid-cols-3 gap-2">
          {colour('arrow', 'Usual')}
          {colour('arrow2', 'Shift')}
          {colour('arrow3', 'Alt')}
        </div>
      </Part>
      <Part title="Letters and numbers">
        <div className="grid grid-cols-2 gap-2">
          {colour('onLight', 'On light squares')}
          {colour('onDark', 'On dark squares')}
        </div>
      </Part>
    </div>
  )
}
