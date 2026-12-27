import { useEffect, useState } from 'react'
import { Avatar } from '../bots/Avatar'
import type { AvatarSpec } from '../bots/portrait'
import type { Bot } from '../bots/types'
import { PIECE_NAME } from '../board/pieces'
import { useLook } from '../look/look'
import { usePieces } from '../look/paint'
import { formatClock } from '../core/clock'
import type { Game } from '../core/game'
import { Bubble } from '../ui/Bubble'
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
      className={`min-w-24 shrink-0 rounded-lg px-3 py-1 text-right text-2xl max-[359px]:min-w-18 max-[359px]:px-2 max-[359px]:text-lg leading-8 font-extrabold tabular-nums ${
        running ? (low ? 'bg-danger text-ground' : 'bg-[#f2f2ed] text-[#262522]') : low ? 'bg-raised text-danger' : 'bg-raised text-muted'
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
  /** Your own face and rating, once there are any. */
  me?: { face: AvatarSpec | null; rating: string | null }
  /** What the bot is saying right now. */
  speech?: string
  game?: Game
  /** Leaves room for a speech bubble under the name on phones. */
  tall?: boolean
}) {
  const { side, name, captured, lead, active, status, bot, me, speech, game, tall } = props
  const piece = usePieces()
  const { taken } = useLook()
  const ring = 'ring-2 ring-gold'
  const kinds = [...new Set(captured)]
  return (
    <div className={`flex items-center gap-2.5 px-3 wide:h-13 wide:px-0 ${tall ? 'h-18 max-[359px]:h-19.5' : 'h-14'}`} data-testid={`player-${side}`}>
      {bot || me?.face ? (
        <Avatar spec={bot?.avatar ?? me!.face!} close className={`shrink-0 wide:w-11 ${bot && tall ? 'w-15' : 'w-11'} ${active ? ring : ''}`} />
      ) : (
        // Without a face yet: a pawn of your own colour.
        <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-[18%] ${side === 'w' ? 'bg-[#a8764c]' : 'bg-[#ecdfc6]'} ${active ? ring : ''}`}>
          <img src={piece(side, 'p')} alt="" className="size-10" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="truncate font-semibold">{name}</span>
          {bot && <span className="shrink-0 text-sm font-semibold text-muted tabular-nums">{bot.elo}</span>}
          {me?.rating && <span className="shrink-0 text-sm font-semibold text-muted tabular-nums">{me.rating}</span>}
          {status && <span className={`shrink-0 text-sm text-muted ${bot ? 'max-wide:hidden short:hidden' : ''}`}>{status}</span>}
        </div>
        {speech ? (
          <Bubble key={speech} tail={14} className="mt-1 w-fit px-2.5 py-1 text-[13px] leading-[1.2] font-medium max-[359px]:text-xs max-[359px]:leading-[1.15] [overflow-wrap:anywhere]" data-testid="speech">
            <span className="line-clamp-3">{speech}</span>
          </Bubble>
        ) : (
        <div
          className={`flex h-5 items-center gap-1.5 ${taken && captured.length ? '' : 'hidden'}`}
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
        )}
      </div>
      {game?.state.clock && <Clock game={game} side={side} />}
    </div>
  )
}
