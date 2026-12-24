import { useEffect, useRef, useState } from 'react'
import { Engine, type Line } from '../engine/engine'
import { workerPort } from '../engine/port'

export interface LiveResult {
  /** The position these lines belong to. */
  fen: string
  lines: Line[]
  depth: number
}

/** Keeps analysing whatever position is on the board, and answers single questions in between. */
export function useLiveEngine(position: { startFen: string; moves: string[]; fen: string } | null, count: number) {
  const engine = useRef<Engine | null>(null)
  const [result, setResult] = useState<LiveResult | null>(null)
  const [broken, setBroken] = useState(false)
  const get = () => (engine.current ??= new Engine(workerPort()))

  useEffect(
    () => () => {
      engine.current?.dispose()
      engine.current = null
    },
    [],
  )

  const key = position && `${position.startFen} ${position.moves.join(' ')} ${count}`
  useEffect(() => {
    if (!position || broken) return
    let off = false
    const { startFen, moves, fen } = position
    const show = (lines: Line[], depth: number) => !off && setResult({ fen, lines, depth })
    // A short pause, so flicking through the moves does not start a search for each one.
    const timer = setTimeout(() => {
      get()
        .search({ startFen, moves, lines: count, limit: { depth: 20, moveTimeMs: 4000 }, onUpdate: show, stale: () => off })
        .then((r) => r.lines.length && show(r.lines, r.candidates.reduce((d, c) => Math.max(d, c.scores.length), 0)))
        .catch(() => !off && setBroken(true))
    }, 140)
    return () => {
      off = true
      clearTimeout(timer)
      engine.current?.stop()
    }
    // `key` stands for everything in `position`.
  }, [key, broken])

  return {
    result: position && result?.fen === position.fen ? result : null,
    broken,
    retry: () => {
      engine.current?.dispose()
      engine.current = null
      setBroken(false)
    },
    /** One careful look at a position. */
    ask: (startFen: string, moves: string[]) => get().search({ startFen, moves, limit: { depth: 16, moveTimeMs: 1200 } }),
  }
}
