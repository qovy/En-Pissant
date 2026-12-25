import { positionKey } from '../review/openingNames'

export interface Played {
  san: string
  /** How many games White won, were drawn, and Black won. */
  won: number
  drawn: number
  lost: number
  games: number
}

export interface Statistics {
  /** Games the whole collection is made of. */
  games: number
  at(fen: string): Played[]
}

export function readStatistics(text: string): Statistics {
  const [games, ...rows] = text.split('\n')
  // Unpacked only when somebody looks at the position.
  const packed = new Map(rows.map((r) => [r.slice(0, r.indexOf('\t')), r.slice(r.indexOf('\t') + 1)]))
  return {
    games: Number(games),
    at: (fen) =>
      (packed.get(positionKey(fen))?.split(',') ?? []).map((m) => {
        const [san, ...n] = m.split(' ')
        const [won, drawn, lost] = n.map((v) => parseInt(v, 36))
        return { san, won, drawn, lost, games: won + drawn + lost }
      }),
  }
}

let loading: Promise<Statistics> | null = null
export const loadStatistics = () =>
  (loading ??= import('./explorer.txt?raw').then(
    (m) => readStatistics(m.default),
    (e) => {
      // Worth another try later.
      loading = null
      throw e
    },
  ))
