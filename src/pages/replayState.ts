import { importPgn, type ImportedGame } from '../core/pgn'
import type { Color } from '../core/types'

const KEY = 'enpissant:replay'
interface Replay {
  game: ImportedGame
  pgn: string
  /** The side you played, when that is known. */
  you: Color | null
}
let current: Replay | null = null

export function openReplay(game: ImportedGame, pgn: string, you: Color | null = null) {
  current = { game, pgn, you }
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ pgn, you }))
  } catch {
    // Only means a page refresh forgets the game.
  }
}

export function getReplay(): Replay | null {
  if (current) return current
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null')
    if (saved) current = { game: importPgn(saved.pgn), pgn: saved.pgn, you: saved.you === 'w' || saved.you === 'b' ? saved.you : null }
  } catch {
    current = null
  }
  return current
}
