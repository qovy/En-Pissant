import { useEffect, useState } from 'react'
import { Avatar } from '../bots/Avatar'
import type { Bot } from '../bots/types'
import { PIECE_NAME } from '../board/pieces'
import { useLook } from '../look/look'
import { usePieces } from '../look/paint'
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
  bot?: Bot
  /** What the bot is saying right now. */
  speech?: string
  game?: Game
}) {
  const { side, name, captured, lead, active, status, bot, speech, game } = props
  const piece = usePieces()
  const { taken } = useLook()
  const kinds = [...new Set(captured)]
  return (
    <div className="flex h-13 items-center gap-3 px-2 wide:px-0" data-testid={`player-${side}`}>
      {bot && <Avatar spec={bot.avatar} className={`w-11 shrink-0 ${active ? 'ring-3 ring-gold' : ''}`} />}
      <span
        aria-hidden="true"
        className={`size-4 shrink-0 rounded-full border-2 ${side === 'w' ? 'border-[#fffaf0] bg-[#fffaf0]' : 'border-muted bg-[#1d150c]'} ${active && !bot ? 'ring-3 ring-gold' : ''} ${bot ? 'hidden' : ''}`}
      />
      {speech ? (
        // Takes the place of the name for a moment, so nothing on screen has to move.
        <div
          data-testid="speech"
          className="relative min-w-0 flex-1 before:absolute before:top-1/2 before:-left-1.5 before:size-3 before:-translate-y-1/2 before:rotate-45 before:bg-ink"
        >
          <p className="relative line-clamp-3 w-fit rounded-xl bg-ink px-3 py-1 text-sm leading-tight font-medium text-ground max-[359px]:px-2 max-[359px]:text-xs">
            {speech}
          </p>
        </div>
      ) : (
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="truncate font-semibold">{name}</span>
          {bot && <span className="shrink-0 text-sm font-semibold text-muted tabular-nums">{bot.elo}</span>}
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
          {taken && kinds.map((k) => (
            <span key={k} className="flex">
              {captured
                .filter((c) => c === k)
                .map((c, i) => (
                  <img key={i} src={piece(other(side), c)} alt="" className={`size-5 ${side === 'w' ? 'ep-rim' : ''} ${i ? '-ml-3' : ''}`} />
                ))}
            </span>
          ))}
          {lead > 0 && <span className="text-sm font-semibold text-muted">+{lead}</span>}
        </div>
      </div>
      )}
      {game?.state.clock && <Clock game={game} side={side} />}
    </div>
  )
}
