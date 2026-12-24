export interface OpeningName {
  eco: string
  name: string
}

/** A short fingerprint of a position: pieces, side to move and castling. Must match scripts/openings.mjs. */
export function positionKey(fen: string): string {
  const text = fen.split(' ').slice(0, 3).join(' ')
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}

let names: Promise<Map<string, OpeningName>> | null = null

const loadNames = () =>
  (names ??= import('./openings.txt?raw').then(
    (m) =>
      new Map(
        m.default.split('\n').map((l) => {
          const [key, eco, name] = l.split('\t')
          return [key, { eco, name }]
        }),
      ),
  ))

/** The opening reached after each move, or null while a position has no name of its own. `fens` starts with the first position. */
export async function nameOpenings(fens: string[]): Promise<(OpeningName | null)[]> {
  const known = await loadNames()
  return fens.map((f) => known.get(positionKey(f)) ?? null)
}
