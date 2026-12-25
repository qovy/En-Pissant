/**
 * Makes src/learn/explorer.txt, the move statistics of the opening explorer, from a month of rated Lichess games (CC0).
 * Download https://database.lichess.org/standard/lichess_db_standard_rated_2013-12.pgn.zst, then run:
 *   node scripts/explorer.mjs path/to/lichess_db_standard_rated_2013-12.pgn.zst
 */
import { writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { positionKey } from './openings.mjs'
import { rows } from './zst.mjs'

const [file] = process.argv.slice(2)
if (!file) throw new Error('Give the path of the downloaded file.')

const PLIES = 24
/** Both players on average at least this strong, and no games faster than three minutes or so. */
const RATING = Number(process.env.RATING ?? 1600)
const SECONDS = 180
/** A position is listed when this many games reached it, and a move when this many games played it. */
const GAMES = Number(process.env.GAMES ?? 8)
const MOVES = 3

const RESULTS = { '1-0': 0, '1/2-1/2': 1, '0-1': 2 }

/**
 * All games as one tree of moves, each with its results. Nothing needs a chess board until the rare lines are gone.
 * A move played only once keeps the rest of its game as plain text, or the tree would not fit in memory.
 */
const node = (rest) => ({ n: [0, 0, 0], next: null, rest })
const root = node(null)
let tags = {}
let read = 0
let used = 0
for (const line of rows(file)) {
  if (line[0] === '[') {
    const m = /^\[(\w+) "(.*)"\]/.exec(line)
    if (m) tags[m[1]] = m[2]
    continue
  }
  read++
  const { Result, WhiteElo, BlackElo, TimeControl = '' } = tags
  tags = {}
  const result = RESULTS[Result]
  const [base, inc] = TimeControl.split('+').map(Number)
  if (result === undefined || !((Number(WhiteElo) + Number(BlackElo)) / 2 >= RATING) || !(base + 40 * inc >= SECONDS)) continue
  const moves = line.replace(/\{[^}]*\}/g, '').split(/\s+/).filter((t) => t && !/^\d+\.|^[01*]/.test(t)).map((t) => t.replace(/[?!]+$/, ''))
  if (moves.length < 10) continue
  used++
  add(root, moves.slice(0, PLIES), result)
}

function add(at, moves, result) {
  for (let i = 0; ; i++) {
    if (at.rest) {
      const rest = at.rest
      at.rest = null
      if (rest.length) {
        const made = step(at, rest[0], rest.slice(1))
        made.n[at.first]++
        made.first = at.first
      }
    }
    at.n[result]++
    if (i === moves.length) return
    const next = at.next?.get(moves[i])
    if (!next) {
      const made = step(at, moves[i], moves.slice(i + 1))
      made.n[result]++
      made.first = result
      return
    }
    at = next
  }
}
function step(at, san, rest) {
  const made = node(rest)
  ;(at.next ??= new Map()).set(san, made)
  return made
}

/** Positions by their key, so lines that lead to the same place by another way are counted together. */
const known = new Map()
const sum = (n) => n[0] + n[1] + n[2]
const chess = new Chess()
const walk = (at) => {
  const key = positionKey(chess.fen())
  let moves = known.get(key)
  if (!moves) known.set(key, (moves = new Map()))
  for (const [san, next] of at.next ?? []) {
    if (sum(next.n) < 2) continue
    const m = chess.move(san)
    const all = moves.get(m.san) ?? [0, 0, 0]
    next.n.forEach((v, i) => (all[i] += v))
    moves.set(m.san, all)
    walk(next)
    chess.undo()
  }
}
walk(root)

const lines = []
for (const [key, moves] of known) {
  const list = [...moves].filter(([, n]) => sum(n) >= MOVES).sort((a, b) => sum(b[1]) - sum(a[1]))
  if (list.reduce((s, [, n]) => s + sum(n), 0) < GAMES) continue
  lines.push(`${key}\t${list.map(([san, n]) => `${san} ${n.map((v) => v.toString(36)).join(' ')}`).join(',')}`)
}
const text = `${used}\n${lines.join('\n')}`
writeFileSync('src/learn/explorer.txt', text)
console.log(`Read ${read} games, used ${used}, wrote ${lines.length} positions, ${Math.round(text.length / 1024)} KB`)
