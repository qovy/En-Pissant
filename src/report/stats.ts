import type { Color } from '../core/types'
import type { SavedGame } from '../storage/games'
import { KINDS, type Digest, type Digests, type Kind, type Mistake } from './digest'

export type Outcome = 'won' | 'drawn' | 'lost'
export const outcomeOf = (g: SavedGame): Outcome | null =>
  !g.you || g.result === '*' ? null : g.result === '1/2-1/2' ? 'drawn' : (g.result === '1-0') === (g.you === 'w') ? 'won' : 'lost'

export interface Tally {
  won: number
  drawn: number
  lost: number
}
export interface OpeningRow extends Tally {
  name: string
  side: Color
  games: number
  /** Average, over the games that were checked. */
  accuracy: number
}
export interface Report {
  total: Tally
  games: number
  checked: { game: SavedGame; digest: Digest }[]
  accuracy: number | null
  phases: (number | null)[]
  kinds: { kind: Kind; count: number }[]
  openings: OpeningRow[]
}

const mean = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : null)
/** "Sicilian Defense: Najdorf Variation" belongs to the Sicilian. */
export const family = (name: string) => name.split(/[:,]/)[0].trim()

export function report(all: SavedGame[], digests: Digests, side: Color | null, last = Infinity): Report {
  const games = all.filter((g) => g.you && (!side || g.you === side)).sort((a, b) => b.endedAt - a.endedAt).slice(0, last)
  const total: Tally = { won: 0, drawn: 0, lost: 0 }
  const rows = new Map<string, OpeningRow & { sum: number }>()
  const kinds = new Map<Kind, number>()
  const phases = [[0, 0], [0, 0], [0, 0]]
  const checked: Report['checked'] = []
  for (const g of games) {
    const o = outcomeOf(g)
    if (o) total[o]++
    const d = digests[g.id]
    if (!d) continue
    checked.unshift({ game: g, digest: d })
    d.phases.forEach(([s, n], i) => ((phases[i][0] += s), (phases[i][1] += n)))
    for (const m of d.mistakes) kinds.set(m.kind, (kinds.get(m.kind) ?? 0) + 1)
    if (!d.opening) continue
    const name = family(d.opening)
    const key = g.you + name
    const row = rows.get(key) ?? { name, side: g.you!, games: 0, won: 0, drawn: 0, lost: 0, accuracy: 0, sum: 0 }
    row.games++
    row.sum += d.accuracy
    row.accuracy = row.sum / row.games
    if (o) row[o]++
    rows.set(key, row)
  }
  return {
    total, games: games.length, checked,
    accuracy: mean(checked.map((c) => c.digest.accuracy)),
    // A handful of moves says nothing yet.
    phases: phases.map(([s, n]) => (n >= 10 ? s / n : null)),
    kinds: (Object.keys(KINDS) as Kind[]).map((kind) => ({ kind, count: kinds.get(kind) ?? 0 })).filter((k) => k.count).sort((a, b) => b.count - a.count),
    openings: [...rows.values()].map(({ sum: _, ...r }) => r).sort((a, b) => b.games - a.games || a.name.localeCompare(b.name)),
  }
}

/** The part of the game that costs you the most, once it stands out. */
export function weakest(phases: (number | null)[]): number | null {
  const known = phases.flatMap((p, i) => (p === null ? [] : [{ p, i }])).sort((a, b) => a.p - b.p)
  return known.length > 1 && known[1].p - known[0].p >= 2 ? known[0].i : null
}

export interface OwnMistake {
  game: SavedGame
  mistake: Mistake
}
export const ownMistakes = (games: SavedGame[], digests: Digests): OwnMistake[] =>
  games.flatMap((game) => (digests[game.id]?.mistakes ?? []).map((mistake) => ({ game, mistake })))

/** Worst first among those never tried, so the most useful ones come early. */
export const dueMistakes = (all: OwnMistake[], now: number) =>
  all.filter((m) => !m.mistake.learnt && m.mistake.due <= now).sort((a, b) => a.mistake.due - b.mistake.due || b.mistake.loss - a.mistake.loss)
