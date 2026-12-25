import { readFileSync } from 'node:fs'
import { zstdDecompressSync } from 'node:zlib'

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

/** All lines of a downloaded Lichess file, one piece at a time, since the whole table would not fit in one string. */
export function* rows(path) {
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
