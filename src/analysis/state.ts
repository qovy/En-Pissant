import { checkFen, DEFAULT_POSITION } from '../core/rules'

export interface Analysis {
  startFen: string
  /** In e2e4 form. */
  moves: string[]
  side: 'w' | 'b'
}
const KEY = 'enpissant:analysis'
let current: Analysis | null = null

/** What was on the board, kept until the app is closed. */
export const analysis = {
  get(): Analysis {
    if (current) return current
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Analysis | null
      const fen = s && checkFen(s.startFen)
      if (s && fen && fen.ok && Array.isArray(s.moves) && (s.side === 'w' || s.side === 'b')) return (current = { ...s, startFen: fen.fen })
    } catch {
      // Blocked or damaged. Start afresh.
    }
    return (current = { startFen: DEFAULT_POSITION, moves: [], side: 'w' })
  },
  set(s: Analysis) {
    current = s
    try {
      sessionStorage.setItem(KEY, JSON.stringify(s))
    } catch {
      // Only lost when the page is reloaded.
    }
  },
}
