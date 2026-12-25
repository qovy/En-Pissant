import { importPgn } from '../core/pgn'
import { positionKey } from '../review/openingNames'
import { addGames, type SavedGame } from '../storage/games'

const KEPT = /^(Event|Site|Date|Round|White|Black|Result|UTCDate|UTCTime|WhiteElo|BlackElo|TimeControl|Termination|FEN|SetUp|Variant|ECO|Opening)$/

/** Without clock times and links, which would fill the storage for nothing. */
export const slim = (pgn: string) =>
  pgn
    .split('\n')
    .filter((l) => {
      const tag = /^\s*\[\s*([A-Za-z0-9_]+)\s+"/.exec(l)
      return !tag || KEPT.test(tag[1])
    })
    .join('\n')
    .replace(/\{\s*(\[%[^\]]*\]\s*)+\}/g, '')
    .replace(/ {2,}/g, ' ')

const tag = (pgn: string, name: string) => new RegExp(`\\[\\s*${name}\\s+"([^"]*)"`).exec(pgn)?.[1]?.trim() ?? ''

/** Everybody who plays in these games, the most frequent first. That is nearly always whoever downloaded them. */
export function playersIn(pgns: string[]): { name: string; games: number }[] {
  const count = new Map<string, { name: string; games: number }>()
  for (const p of pgns)
    for (const name of [tag(p, 'White'), tag(p, 'Black')]) {
      if (!name || name === '?') continue
      const row = count.get(name.toLowerCase()) ?? { name, games: 0 }
      row.games++
      count.set(name.toLowerCase(), row)
    }
  return [...count.values()].sort((a, b) => b.games - a.games)
}

function dateOf(pgn: string, fallback: number): number {
  const day = (tag(pgn, 'UTCDate') || tag(pgn, 'Date')).split('.').map(Number)
  if (day.length !== 3 || day.some((n) => !n)) return fallback
  const [h = 12, m = 0, s = 0] = tag(pgn, 'UTCTime') ? tag(pgn, 'UTCTime').split(':').map(Number) : []
  const t = Date.UTC(day[0], day[1] - 1, day[2], h, m, s)
  return Number.isFinite(t) && t <= fallback ? t : fallback
}

/** One game as it is kept on the Games page. Null when it cannot be read, was not finished or is not yours. */
export function toSaved(pgn: string, you: string, now: number): SavedGame | null {
  try {
    const small = slim(pgn)
    const game = importPgn(small)
    const me = you.toLowerCase()
    const side = game.white.toLowerCase() === me ? 'w' : game.black.toLowerCase() === me ? 'b' : null
    if (!side || !game.moves.length || !['1-0', '0-1', '1/2-1/2'].includes(game.result)) return null
    const endedAt = dateOf(pgn, now)
    const id = `pgn-${positionKey([game.white, game.black, tag(pgn, 'UTCDate') + tag(pgn, 'Date') + tag(pgn, 'UTCTime'), game.startFen, ...game.moves.map((m) => m.from + m.to)].join('/').replaceAll(' ', '_'))}`
    return { id, pgn: small, white: game.white, black: game.black, result: game.result, you: side, moves: Math.ceil(game.moves.length / 2), endedAt }
  } catch {
    return null
  }
}

/** Reads in small portions, so the screen stays alive. */
export async function bring(pgns: string[], you: string, onProgress: (done: number) => void, stopped: () => boolean) {
  const found: SavedGame[] = []
  const now = Date.now()
  for (let i = 0; i < pgns.length && !stopped(); i++) {
    const g = toSaved(pgns[i], you, now)
    if (g) found.push(g)
    if (i % 5 === 4) {
      onProgress(i + 1)
      await new Promise((r) => setTimeout(r))
    }
  }
  if (stopped()) return null
  return { added: addGames(found), usable: found.length, skipped: pgns.length - found.length }
}
