import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { fileOf, rankOf, type Color, type PromotionPiece, type Square } from '../core/types'
import { usePieces } from '../look/paint'
import { PIECE_NAME } from './pieces'

const CHOICES: PromotionPiece[] = ['q', 'n', 'r', 'b']

export function PromotionPicker(props: {
  square: Square
  color: Color
  orientation: Color
  onPick: (p: PromotionPiece) => void
  onCancel: () => void
}) {
  const { square, color, orientation, onPick, onCancel } = props
  const ref = useRef<HTMLDivElement>(null)
  const piece = usePieces()
  // The picker opens right under the finger that made the move. Without this, lifting that finger
  // would count as tapping the queen. Keyboard presses arrive with detail 0 and are always fine.
  const armed = useRef(false)
  const choose = (e: React.MouseEvent, act: () => void) => (armed.current || e.detail === 0) && act()
  const col = orientation === 'w' ? fileOf(square) : 7 - fileOf(square)
  const atTop = (rankOf(square) === 7) === (orientation === 'w')

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    ref.current?.querySelector('button')?.focus({ preventScroll: true })
    return () => before?.focus?.({ preventScroll: true })
  }, [])

  const onKey = (e: React.KeyboardEvent) => {
    e.stopPropagation()
    const buttons = [...ref.current!.querySelectorAll('button')]
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (e.key === 'Escape') onCancel()
    else if (step) {
      e.preventDefault()
      const dir = atTop ? step : -step
      buttons[(i + dir + buttons.length) % buttons.length].focus()
    }
  }

  return (
    <div className="ep-promo-back" onPointerDown={(e) => (e.stopPropagation(), e.target === e.currentTarget && onCancel())}>
      <div
        ref={ref}
        role="dialog"
        aria-label="Choose a piece to promote to"
        className="ep-promo"
        onPointerDownCapture={() => (armed.current = true)}
        style={{ left: `${col * 12.5}%`, [atTop ? 'top' : 'bottom']: 0, flexDirection: atTop ? 'column' : 'column-reverse' }}
        onKeyDown={onKey}
      >
        {CHOICES.map((p) => (
          <button key={p} type="button" aria-label={`Promote to ${PIECE_NAME[p]}`} onClick={(e) => choose(e, () => onPick(p))}>
            <img src={piece(color, p)} alt="" draggable={false} />
          </button>
        ))}
        <button type="button" className="ep-promo-x" aria-label="Cancel" onClick={(e) => choose(e, onCancel)}>
          <X size={20} />
        </button>
      </div>
    </div>
  )
}
