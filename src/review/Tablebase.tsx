import { useEffect, useMemo, useState } from 'react'
import { askTablebase, cachedTablebase, moveNote, pieceCount, tablebaseFen, verdict, type TablebaseResult } from '../analysis/tablebase'

interface State {
  key: string
  result: TablebaseResult | null
  failed: boolean
}

/** The exact result for a position, when it is small enough for the tablebase. */
export function useTablebase(fen: string) {
  const key = useMemo(() => tablebaseFen(fen), [fen])
  const [state, setState] = useState<State | null>(() => (key ? { key, result: cachedTablebase(key), failed: false } : null))

  useEffect(() => {
    if (!key) return
    const hit = cachedTablebase(key)
    if (hit) {
      setState({ key, result: hit, failed: false })
      return
    }
    let off = false
    setState({ key, result: null, failed: false })
    void askTablebase(key).then((result) => {
      if (!off) setState({ key, result, failed: !result })
    })
    return () => {
      off = true
    }
  }, [key])

  const mine = key && state?.key === key ? state : null
  return {
    /** The FEN the tablebase was asked about, or null when there are too many pieces. */
    key,
    result: mine?.result ?? null,
    failed: mine?.failed ?? false,
    loading: !!key && !mine?.result && !mine?.failed,
  }
}

/**
 * Shows the exact endgame result, and the best moves that go with it.
 * With `onPlay`, each move can be pressed to play it on the board.
 */
export function Tablebase({ fen, onPlay }: { fen: string; onPlay?: (uci: string) => void }) {
  const tb = useTablebase(fen)
  if (!tb.key) return null
  const { result } = tb
  const pieces = pieceCount(tb.key)
  return (
    <section aria-label="Endgame tablebase" data-testid="tablebase" className="rounded-xl bg-panel p-2 wide:bg-raised">
      <div className="flex items-center justify-between gap-2 pl-1 text-sm text-muted">
        <span>Tablebase · {pieces} pieces</span>
        <span>{result ? 'Exact' : tb.failed ? 'Not available' : 'Looking up…'}</span>
      </div>
      {result ? (
        <>
          <p className="px-1 pb-1 font-semibold" data-testid="tablebase-verdict">
            {verdict(tb.key, result)}
          </p>
          {!!result.moves.length && (
            <ol className="space-y-1">
              {result.moves.map((m, k) => (
                <li key={m.uci} className="flex h-9 items-center gap-1 wide:h-8">
                  <b className="w-12 shrink-0 text-right tabular-nums">{m.san}</b>
                  {onPlay ? (
                    <button
                      type="button"
                      onClick={() => onPlay(m.uci)}
                      className="min-h-9 shrink-0 rounded-md px-1 text-[0.95rem] hover:bg-line wide:min-h-8"
                    >
                      {moveNote(m)}
                    </button>
                  ) : (
                    <span className="min-w-0 truncate px-1 text-[0.95rem]">{moveNote(m)}</span>
                  )}
                  {k === 0 && <span className="sr-only">(best move)</span>}
                </li>
              ))}
            </ol>
          )}
        </>
      ) : (
        <p className="px-1 pb-1 text-sm text-muted">
          {tb.failed ? 'The exact result is not available right now.' : 'Looking up the exact result…'}
        </p>
      )}
    </section>
  )
}
