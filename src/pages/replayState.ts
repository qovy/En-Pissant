import { importPgn, type ImportedGame } from '../core/pgn'

const KEY = 'enpissant:replay'
let current: { game: ImportedGame; pgn: string } | null = null

export function openReplay(game: ImportedGame, pgn: string) {
  current = { game, pgn }
  try {
    sessionStorage.setItem(KEY, pgn)
  } catch {
    // Only means a page refresh forgets the game.
  }
}

export function getReplay() {
  if (current) return current
  try {
    const pgn = sessionStorage.getItem(KEY)
    if (pgn) current = { game: importPgn(pgn), pgn }
  } catch {
    current = null
  }
  return current
}
