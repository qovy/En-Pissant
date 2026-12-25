import { CAPTURES, MATES, MOVES, setLook, SOUNDS, useLook } from '../look/look'
import { playSound } from '../sound/sound'
import { setSetting, useSettings } from '../storage/settings'
import { Toggle } from '../ui/ui'
import { Chips, Part, Slider } from './StylePage'

export function EffectsTab() {
  const look = useLook()
  const s = useSettings()
  return (
    <>
      <p className="text-sm text-muted">Use the Move, Capture and Mate buttons by the board to see each one.</p>
      <Part title="Moves">
        <Chips label="How pieces move" options={MOVES} value={look.move} onPick={(move) => setLook({ move })} />
        {look.move !== 'jump' && <Slider label="Time per move" value={look.speed} min={60} max={600} step={10} show={(v) => `${(v / 1000).toFixed(2)} s`} onChange={(speed) => setLook({ speed })} />}
      </Part>
      <Part title="Captures">
        <Chips label="When a piece is taken" options={CAPTURES} value={look.capture} onPick={(capture) => setLook({ capture })} />
      </Part>
      <Part title="Checkmate">
        <Chips label="At checkmate" options={MATES} value={look.mate} onPick={(mate) => setLook({ mate })} />
      </Part>
      <Part title="Sounds">
        <Chips
          label="Sounds"
          options={SOUNDS}
          value={look.sounds}
          onPick={(sounds) => {
            setLook({ sounds })
            playSound('move', sounds)
            setTimeout(() => playSound('capture', sounds), 350)
          }}
        />
        <Toggle label="Sound effects" checked={s.sound} onChange={(v) => setSetting('sound', v)} />
        {s.sound && <Slider label="Volume" value={Math.round(s.volume * 100)} min={0} max={100} onChange={(v) => setSetting('volume', v / 100)} onDone={() => playSound('move')} />}
      </Part>
    </>
  )
}
