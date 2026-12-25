import type { Color } from '../core/types'

export interface ExplorerState {
  /** From the first move, in ordinary notation. */
  moves: string[]
  side: Color
}

const KEY = 'enpissant:explorer'
let current: ExplorerState | null = null

/** Where the explorer was left. Kept until the app is closed. */
export const explorerAt = {
  get(): ExplorerState {
    if (current) return current
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as ExplorerState | null
      if (s && Array.isArray(s.moves) && (s.side === 'w' || s.side === 'b')) return (current = s)
    } catch {
      // Blocked or damaged. Start afresh.
    }
    return (current = { moves: [], side: 'w' })
  },
  set(s: ExplorerState) {
    current = s
    try {
      sessionStorage.setItem(KEY, JSON.stringify(s))
    } catch {
      // Only lost when the page is reloaded.
    }
  },
}
