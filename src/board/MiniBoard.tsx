import { memo } from 'react'
import { boardMap } from '../core/rules'
import type { Color } from '../core/types'
import { useBoardLook, usePieces } from '../look/paint'

/** A small picture of a position, in the board and pieces of your style. Only decoration: the text beside it says what it is. */
export const MiniBoard = memo(function MiniBoard({ fen, side = 'w', className = '' }: { fen: string; side?: Color; className?: string }) {
  const look = useBoardLook()
  const piece = usePieces()
  return (
    <span aria-hidden="true" className={`ep-mini relative block aspect-square shrink-0 overflow-hidden rounded-lg ${className}`} style={look.squares}>
      {Object.entries(boardMap(fen)).map(([square, p]) => {
        const file = square.charCodeAt(0) - 97
        const rank = Number(square[1]) - 1
        const [x, y] = side === 'w' ? [file, 7 - rank] : [7 - file, rank]
        return <img key={square} src={piece(p.color, p.type)} alt="" draggable={false} className="absolute size-[12.5%]" style={{ left: `${x * 12.5}%`, top: `${y * 12.5}%` }} />
      })}
    </span>
  )
})
