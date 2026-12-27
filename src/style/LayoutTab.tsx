import { Check } from 'lucide-react'
import { FONTS } from '../look/fonts'
import { setLook, useLook } from '../look/look'
import { Choices, Toggle } from '../ui/ui'
import { Part, Slider } from './StylePage'

export function LayoutTab() {
  const look = useLook()
  return (
    <>
      <Part title="Font">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Font">
          {(Object.keys(FONTS) as (keyof typeof FONTS)[]).map((id) => {
            const f = FONTS[id]
            return (
              <button key={id} type="button" aria-pressed={look.font === id} onClick={() => setLook({ font: id })} className="ep-pick relative min-h-18 rounded-xl bg-raised px-3 py-2 text-left hover:bg-line">
                <span className="block truncate pr-5 text-lg leading-tight" style={{ fontFamily: f.display, fontWeight: f.weight, letterSpacing: `${f.tight}em` }}>
                  {f.name}
                </span>
                <span className="block text-sm leading-snug text-muted" style={{ fontFamily: f.text }}>
                  {f.about}
                </span>
                {look.font === id && <Check size={16} strokeWidth={3} className="absolute top-2.5 right-2.5 text-gold" />}
              </button>
            )
          })}
        </div>
      </Part>
      <Part title="Board">
        <Slider label="Board size" value={look.boardSize} min={60} max={100} onChange={(boardSize) => setLook({ boardSize })} />
      </Part>
      <Choices
        label="Moves and buttons, on wide screens"
        value={look.panel}
        onChange={(panel) => setLook({ panel })}
        options={[
          { value: 'left', label: 'Left' },
          { value: 'right', label: 'Right' },
        ]}
      />
      <Part title="Everything else">
        <Slider label="Text size" value={look.text} min={90} max={125} onChange={(text) => setLook({ text })} />
        <Slider label="Round corners" value={look.corners} min={0} max={160} onChange={(corners) => setLook({ corners })} />
        <Toggle label="Show taken pieces" hint="Beside the names during a game" checked={look.taken} onChange={(taken) => setLook({ taken })} />
      </Part>
    </>
  )
}
