/**
 * Makes the puzzle files in public/puzzles from the open Lichess puzzle database (CC0).
 * Download https://database.lichess.org/lichess_db_puzzle.csv.zst, then run:
 *   node scripts/puzzles.mjs path/to/lichess_db_puzzle.csv.zst
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { zstdDecompressSync } from 'node:zlib'
import { Chess } from 'chess.js'

const TOTAL = Number(process.env.TOTAL ?? 60_000)
const PER_THEME = 500
const CHUNK = 500
const LOW = 400
const HIGH = 2900
/** Tags about length, players or the size of the advantage, which say nothing about how to solve it. */
const SKIP = new Set(['short', 'long', 'veryLong', 'oneMove', 'master', 'masterVsMaster', 'superGM', 'crushing', 'advantage', 'equality', 'mate', 'castling'])

const [file] = process.argv.slice(2)
if (!file) throw new Error('Give the path of the downloaded file.')

/** An even, repeatable shuffle: the same download always gives the same choice. */
const luck = (id) => createHash('md5').update(id).digest().readUInt32BE(0)

/** Keeps the `size` luckiest items without holding on to millions. */
class Lucky {
  items = []
  constructor(size) {
    this.size = size
  }
  add(p) {
    this.items.push(p)
    if (this.items.length >= this.size * 3) this.trim()
  }
  trim() {
    this.items.sort((a, b) => a.luck - b.luck)
    this.items.length = Math.min(this.items.length, this.size)
    return this.items
  }
}

/** The length of the compressed piece that starts at `o`. */
function pieceLength(b, o) {
  const magic = b.readUInt32LE(o)
  // Lichess puts a small note, holding no data, before each piece. Node's reader stumbles over those.
  if (magic >>> 4 === 0x184d2a5) return { note: true, length: 8 + b.readUInt32LE(o + 4) }
  if (magic !== 0xfd2fb528) throw new Error('This is not a complete .zst file.')
  const flags = b[o + 4]
  const single = (flags >> 5) & 1
  let p = o + 5 + (single ? 0 : 1) + [0, 1, 2, 4][flags & 3] + [single, 2, 4, 8][flags >> 6]
  for (let last = 0; !last; ) {
    const head = b.readUIntLE(p, 3)
    last = head & 1
    p += 3 + (((head >> 1) & 3) === 1 ? 1 : head >> 3)
  }
  return { note: false, length: p + (flags & 4 ? 4 : 0) - o }
}

/** All rows, one piece at a time, since the whole table would not fit in one string. */
function* rows(path) {
  const b = readFileSync(path)
  if (!path.endsWith('.zst')) return yield* b.toString().split('\n').filter(Boolean)
  let rest = Buffer.alloc(0)
  for (let o = 0; o < b.length; ) {
    const { note, length } = pieceLength(b, o)
    if (!note) {
      const data = Buffer.concat([rest, zstdDecompressSync(b.subarray(o, o + length))])
      const end = data.lastIndexOf(10) + 1
      yield* data.toString('utf8', 0, end).split('\n').filter(Boolean)
      rest = Buffer.from(data.subarray(end))
    }
    o += length
  }
  if (rest.length) yield rest.toString()
}

const bandOf = (rating) => Math.min(HIGH, Math.max(LOW, Math.floor(rating / 100) * 100))
const bands = new Map()
const byTheme = new Map()
let read = 0
for (const row of rows(file)) {
  const [id, fen, moves, ratingText, rd, popularity, plays, tags] = row.split(',')
  if (id === 'PuzzleId') continue
  read++
  const rating = Number(ratingText)
  // Well tested and well liked. Very hard and very easy puzzles are played less, so ask less of them.
  const rare = rating < 700 || rating > 2400
  if (!(Number(rd) <= (rare ? 95 : 85)) || Number(popularity) < (rare ? 80 : 90) || Number(plays) < (rare ? 150 : 1000)) continue
  const p = { id, fen, moves: moves.split(' '), rating, themes: tags.split(' ').filter((t) => t && !SKIP.has(t)), luck: luck(id) }
  if (p.moves.length < 2 || p.moves.length % 2) continue
  const band = bandOf(rating)
  if (!bands.has(band)) bands.set(band, new Lucky(TOTAL / 4))
  bands.get(band).add(p)
  for (const t of p.themes) {
    if (!byTheme.has(t)) byTheme.set(t, new Lucky(PER_THEME))
    byTheme.get(t).add(p)
  }
}

// Every theme gets its share first. The rest is spread over the bands, most where most players are.
const chosen = new Map()
for (const list of byTheme.values()) for (const p of list.trim()) chosen.set(p.id, p)
const weight = (band) => Math.exp(-(((band - 1350) / 750) ** 2)) + 0.12
const sum = [...bands.keys()].reduce((s, b) => s + weight(b), 0)
let spare = 0
for (const [band, list] of [...bands].sort((a, b) => weight(a[0]) - weight(b[0]))) {
  const want = Math.round((TOTAL * weight(band)) / sum + spare)
  let have = [...chosen.values()].filter((p) => bandOf(p.rating) === band).length
  for (const p of list.trim()) {
    if (have >= want) break
    if (!chosen.has(p.id)) {
      chosen.set(p.id, p)
      have++
    }
  }
  // What a thin band cannot fill goes to the next, larger one.
  spare = Math.max(0, want - have)
}

/** Only puzzles our own rules engine can play through get in. */
function check(p) {
  const chess = new Chess(p.fen)
  for (const m of p.moves) chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
  const n = p.themes.find((t) => /^mateIn[1-5]$/.test(t))
  if (n && !chess.isCheckmate()) throw new Error('no mate at the end')
}
let refused = 0
const good = [...chosen.values()].filter((p) => {
  try {
    check(p)
    return true
  } catch (e) {
    refused++
    console.warn(`Left out ${p.id}: ${e.message}`)
    return false
  }
})

const themes = [...new Set(good.flatMap((p) => p.themes))].sort()
const out = 'public/puzzles'
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const chunks = []
const digest = createHash('md5')
for (const band of [...new Set(good.map((p) => bandOf(p.rating)))].sort((a, b) => a - b)) {
  const list = good.filter((p) => bandOf(p.rating) === band).sort((a, b) => a.luck - b.luck)
  const parts = Math.max(1, Math.round(list.length / CHUNK))
  for (let i = 0; i < parts; i++) {
    const part = list.slice(Math.floor((i * list.length) / parts), Math.floor(((i + 1) * list.length) / parts))
    const text = part
      .map((p) => [p.id, p.fen.split(' ').slice(0, 4).join(' '), p.moves.join(' '), p.rating, p.themes.map((t) => themes.indexOf(t)).join()].join('|'))
      .join('\n')
    digest.update(text)
    const name = `${band}-${i + 1}.txt`
    writeFileSync(`${out}/${name}`, text)
    chunks.push({ file: name, from: band, count: part.length, themes: themes.map((t) => part.filter((p) => p.themes.includes(t)).length) })
  }
}
writeFileSync(`${out}/index.json`, JSON.stringify({ version: digest.digest('hex').slice(0, 10), total: good.length, themes, chunks }))
console.log(`Read ${read}, kept ${good.length} in ${chunks.length} files, refused ${refused}`)
for (const t of themes) console.log(`${t}: ${good.filter((p) => p.themes.includes(t)).length}`)
