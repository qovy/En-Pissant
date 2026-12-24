import { Chess } from 'chess.js'
import type { Line } from '../engine/engine'
import { playUci } from '../coach/exchange'
import { evalText } from './comment'

/** The engine's favourite lines. Every move can be pressed to see the position after it. */
export function EngineLines(props: {
  fen: string
  lines: Line[]
  depth: number | null
  count: number
  onCount: (n: number) => void
  onPlay: (moves: string[]) => void
}) {
  const { fen, lines, depth, count, onCount, onPlay } = props
  const white = fen.split(' ')[1] === 'w'
  const number = Number(fen.split(' ')[5])
  return (
    <section aria-label="Engine lines" data-testid="lines" className="rounded-xl bg-panel p-2 wide:bg-raised">
      <div className="flex items-center justify-between gap-2 pl-1 text-sm text-muted">
        <span>{depth ? `Stockfish, depth ${depth}` : 'Stockfish is thinking…'}</span>
        <span className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Fewer lines"
            disabled={count <= 1}
            onClick={() => onCount(count - 1)}
            className="grid size-11 place-items-center rounded-lg text-lg wide:size-9 font-bold hover:bg-line hover:text-ink disabled:opacity-40"
          >
            −
          </button>
          {count === 1 ? '1 line' : `${count} lines`}
          <button
            type="button"
            aria-label="More lines"
            disabled={count >= 5}
            onClick={() => onCount(count + 1)}
            className="grid size-11 place-items-center rounded-lg text-lg wide:size-9 font-bold hover:bg-line hover:text-ink disabled:opacity-40"
          >
            +
          </button>
        </span>
      </div>
      <ol className="space-y-1">
        {Array.from({ length: count }, (_, k) => {
          const l = lines[k]
          if (!l) return <li key={k} className="h-9 wide:h-8" aria-hidden="true" />
          const chess = new Chess(fen)
          const sans: string[] = []
          for (const m of l.pv.slice(0, 10)) {
            try {
              sans.push(playUci(chess, m).san)
            } catch {
              break
            }
          }
          return (
            <li key={k} className="flex h-9 items-center gap-1 wide:h-8 overflow-x-auto [scrollbar-width:none]">
              <b className="w-12 shrink-0 text-right tabular-nums">{evalText(white ? l.score : -l.score)}</b>
              {sans.map((san, i) => {
                const mover = (i % 2 === 0) === white
                const n = number + Math.floor((i + (white ? 0 : 1)) / 2)
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onPlay(l.pv.slice(0, i + 1))}
                    className="min-h-9 shrink-0 rounded-md wide:min-h-8 px-1 text-[0.95rem] hover:bg-line"
                  >
                    {(mover || i === 0) && <span className="text-muted">{n}{mover ? '.' : '…'} </span>}
                    {san}
                  </button>
                )
              })}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
