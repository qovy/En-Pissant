import { setLook, useLook } from '../look/look'
import { Choices, Toggle } from '../ui/ui'
import { Part, Slider } from './StylePage'

export function LayoutTab() {
  const look = useLook()
  return (
    <>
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
