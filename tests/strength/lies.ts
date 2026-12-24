import { Chess, type Square } from 'chess.js'
import type { Saying } from './lessons'

const TYPE: Record<string, string> = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' }
export const SAN = '(?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?'
const flip = (fen: string) => fen.replace(/ ([wb]) (\S+) \S+/, (_, c, r) => ` ${c === 'w' ? 'b' : 'w'} ${r} -`)

/**
 * Reads a sentence the way a person would and checks each claim on the board with plain chess.js,
 * sharing no code with the coach. Returns what is wrong with it.
 */
export function lies(s: Pick<Saying, 'kind' | 'text' | 'fen' | 'uci'>): string[] {
  const bad: string[] = []
  const start = new Chess(s.fen)
  const mover = start.turn()
  const you = s.kind === 'mine' ? (mover === 'w' ? 'b' : 'w') : mover
  const colour = (w: string) => (w === 'your' ? you : you === 'w' ? 'b' : 'w')
  const move = start.move({ from: s.uci.slice(0, 2), to: s.uci.slice(2, 4), promotion: s.uci[4] })
  const after = start.fen()
  // The better move is discussed too, so allow positions right after any legal move by name.
  const named = [...s.text.matchAll(new RegExp(`(?<![\\w-])${SAN}(?![\\w])`, 'g'))].map((m) => m[0]).filter((x) => /[a-hO]/.test(x))
  const boards = [s.fen, after]
  for (const from of [s.fen, after, flip(after)])
    for (const san of named) {
      const c = new Chess(from)
      try {
        c.move(san)
        boards.push(c.fen())
      } catch {
        // Belongs to one of the other positions.
      }
    }
  const has = (sq: string, type: string, c: string) =>
    boards.some((f) => {
      const p = new Chess(f).get(sq as Square)
      return p?.type === TYPE[type] && p.color === c
    })
  for (const [all, who, type, sq] of s.text.matchAll(/\b(your|my) (pawn|knight|bishop|rook|queen|king) on ([a-h][1-8])/g))
    if (!has(sq, type, colour(who))) bad.push(`no such piece: ${all}`)

  // Lines of moves, in brackets or after a colon, must be legal from start to end.
  for (const m of s.text.matchAll(new RegExp(`[(:] ?((?:${SAN} ?)+)`, 'g'))) {
    const legal = [s.fen, after].some((f) => {
      const c = new Chess(f)
      try {
        m[1].trim().split(/\s+/).forEach((x) => c.move(x))
        return true
      } catch {
        return false
      }
    })
    if (!legal) bad.push(`illegal line: ${m[1]}`)
  }
  // Every move mentioned on its own must be playable in one of the positions under discussion.
  for (const m of s.text.matchAll(new RegExp(`(?:^~ ?|After |starting with |answer with |threat of |threatening |~ )(${SAN})(?![\\w])`, 'g'))) {
    const legal = [s.fen, after, flip(after), flip(s.fen)].some((f) => {
      try {
        return !!new Chess(f).move(m[1])
      } catch {
        return false
      }
    })
    if (!legal) bad.push(`illegal move: ${m[1]}`)
  }
  for (const [, san, type] of s.text.matchAll(new RegExp(`(${SAN}) wins your (\\w+)\\.`, 'g'))) {
    const c = new Chess(after)
    if (c.move(san).captured !== TYPE[type]) bad.push(`${san} does not take a ${type}`)
  }
  for (const [, who, type, sq] of s.text.matchAll(/threatens to take (your|my) (\w+) on ([a-h][1-8])/g)) {
    const ok = boards.some((f) => {
      try {
        const c = new Chess(flip(f))
        return c.turn() !== colour(who) && c.get(sq as Square)?.type === TYPE[type] && c.moves({ verbose: true }).some((m) => m.to === sq)
      } catch {
        return false
      }
    })
    if (!ok) bad.push(`cannot take on ${sq}`)
  }
  for (const [, who, type, sq] of s.text.matchAll(/pins (your|my) (\w+) on ([a-h][1-8]) to the king/g)) {
    const ok = boards.some((f) => {
      const c = new Chess(f)
      const p = c.get(sq as Square)
      if (p?.type !== TYPE[type] || p.color !== colour(who)) return false
      const king = c.findPiece({ type: 'k', color: p.color })[0]
      const foe = p.color === 'w' ? 'b' : 'w'
      const before = c.isAttacked(king, foe)
      c.remove(sq as Square)
      return !before && c.isAttacked(king, foe)
    })
    if (!ok) bad.push(`not pinned: ${sq}`)
  }
  if (/^~ ?I played|^I played/.test(s.text) && !s.text.includes(`I played ${move.san}.`)) bad.push('names the wrong move')
  return bad
}
