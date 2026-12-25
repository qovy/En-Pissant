import { useSyncExternalStore } from 'react'
import type { Color } from '../core/types'
import { load, save } from './local'

export interface SavedGame {
  id: string
  pgn: string
  white: string
  black: string
  /** 1-0, 0-1 or 1/2-1/2. */
  result: string
  /** The side you played, or null for a game between two people on this device. */
  you: Color | null
  moves: number
  endedAt: number
}

export const KEEP = 500

const valid = (g: unknown): g is SavedGame => {
  const s = g as SavedGame | null
  return !!s && [s.id, s.pgn, s.white, s.black, s.result].every((v) => typeof v === 'string') && typeof s.endedAt === 'number' && typeof s.moves === 'number'
}

let games: SavedGame[] = (() => {
  const saved = load<unknown>('games')
  return Array.isArray(saved) ? saved.filter(valid) : []
})()
const listeners = new Set<() => void>()

function commit(next: SavedGame[]) {
  games = next
  // When storage is full, let go of the oldest games first.
  while (!save('games', games) && games.length) games = games.slice(0, Math.floor(games.length / 2))
  listeners.forEach((fn) => fn())
}

export const keepGame = (g: SavedGame) => commit([g, ...games.filter((x) => x.id !== g.id)].slice(0, KEEP))
/**
 * Adds games from a file. Ones already here are left alone. Gives back how many were added: when there
 * are too many, the newest stay, and when storage is full only as many as fit. Games already here are never lost to that.
 */
export function addGames(found: SavedGame[]): number {
  const have = new Set(games.map((g) => g.id))
  const fresh = [...new Map(found.map((g) => [g.id, g])).values()].filter((g) => !have.has(g.id)).sort((a, b) => b.endedAt - a.endedAt)
  for (let n = Math.min(fresh.length, KEEP - games.length); n > 0; n = Math.floor(n / 2)) {
    const next = [...games, ...fresh.slice(0, n)].sort((a, b) => b.endedAt - a.endedAt)
    if (!save('games', next)) continue
    commit(next)
    return n
  }
  return 0
}
export const getGames = () => games

export const dropGame = (id: string) => commit(games.filter((g) => g.id !== id))

export const useGames = () =>
  useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, () => games)
