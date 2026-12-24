import { useEffect, useState } from 'react'
import { PIECE_NAME, pieceUrl } from '../board/pieces'
import { formatClock } from '../core/clock'
import type { Game } from '../core/game'
import { colorName, other, type Color, type PieceSymbol } from '../core/types'

function Clock({ game, side }: { game: Game; side: Color }) {
  const [, tick] = useState(0)
  const running = game.state.clock?.running === side
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => tick((n) => n + 1), 100)
    return () => clearInterval(t)
  }, [running])
  const left = game.timeLeft(side) ?? 0
  const low = left < 20_000
  return (
    <div
      role="timer"
      aria-label={`${colorName(side)}'s clock`}
      data-testid={`clock-${side}`}
      data-running={running || undefined}
      className={`min-w-24 rounded-lg px-3 py-1 text-right text-2xl leading-8 font-extrabold tabular-nums ${
        running ? (low ? 'bg-danger text-ground' : 'bg-gold text-ground') : low ? 'bg-raised text-danger' : 'bg-raised text-muted'
      }`}
    >
      {formatClock(left)}
    </div>
  )
}

export function PlayerBar(props: {
  side: Color
  name: string
  captured: PieceSymbol[]
  /** Material lead in pawns, shown only when positive. */
  lead: number
  active: boolean
  status?: string
  game?: Game
}) {
  const { side, name, captured, lead, active, status, game } = props
  const kinds = [...new Set(captured)]
  return (
    <div className="flex h-13 items-center gap-3 px-2 wide:px-0" data-testid={`player-${side}`}>
      <span
        aria-hidden="true"
        className={`size-4 shrink-0 rounded-full border-2 ${side === 'w' ? 'border-[#fffaf0] bg-[#fffaf0]' : 'border-muted bg-[#1d150c]'} ${active ? 'ring-3 ring-gold' : ''}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="truncate font-semibold">{name}</span>
          {status && <span className="shrink-0 text-sm text-muted">{status}</span>}
        </div>
        <div
          className="flex h-5 items-center gap-1.5"
          data-testid={`captured-${side}`}
          aria-label={
            captured.length
              ? `Captured: ${kinds.map((k) => `${captured.filter((c) => c === k).length} ${PIECE_NAME[k]}`).join(', ')}`
              : undefined
          }
          role={captured.length ? 'img' : undefined}
        >
          {kinds.map((k) => (
            <span key={k} className="flex">
              {captured
                .filter((c) => c === k)
                .map((c, i) => (
                  <img key={i} src={pieceUrl(other(side), c, true)} alt="" className={`size-5 ${i ? '-ml-3' : ''}`} />
                ))}
            </span>
          ))}
          {lead > 0 && <span className="text-sm font-semibold text-muted">+{lead}</span>}
        </div>
      </div>
      {game?.state.clock && <Clock game={game} side={side} />}
    </div>
  )
}
