/**
 * Turns data/openings.tsv into the lookup file the app ships. Run it again after changing the data.
 * The data is the CC0 "chess-openings" collection by Lichess, commit 48a8c0e of 2026-11-20.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'

/** Must match positionKey in src/review/openingNames.ts. */
export function positionKey(fen) {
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

if (process.argv[1]?.endsWith('openings.mjs')) build()

function build() {
  const seen = new Map()
  for (const row of readFileSync('data/openings.tsv', 'utf8').trim().split('\n').slice(1)) {
    const [eco, name, pgn] = row.split('\t')
    const chess = new Chess()
    chess.loadPgn(pgn)
    const key = positionKey(chess.fen())
    const place = chess.fen().split(' ').slice(0, 3).join(' ')
    if (seen.has(key) && seen.get(key).place !== place) throw new Error(`Two positions share a key: ${name}`)
    // British spelling, like the rest of the app.
    if (!seen.has(key)) seen.set(key, { place, line: `${key}\t${eco}\t${name.replaceAll('Defense', 'Defence')}` })
  }
  writeFileSync('src/review/openings.txt', [...seen.values()].map((s) => s.line).join('\n'))
  console.log(`${seen.size} named positions`)
}
