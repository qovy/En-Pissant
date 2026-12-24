import { Chess } from 'chess.js'
import { PIECE_NAME } from '../board/pieces'
import { VALUE } from '../core/material'
import { fileOf, other, rankOf, toSquare, type Color, type PieceSymbol, type Square } from '../core/types'
import { exchange, haul, loosePieces, passTurn, playUci, type Haul, type Taken } from './exchange'

export type ReasonKind =
  | 'mate' | 'wins' | 'promotes' | 'fork' | 'stops' | 'saves' | 'protects' | 'escape' | 'pin' | 'check'
  | 'retake' | 'trade' | 'take' | 'threaten' | 'attack' | 'roam' | 'king' | 'castle' | 'develop' | 'passed' | 'centre' | 'path' | 'file'

/** Something about a move that has been checked on the board. `text` follows the word "It". */
export interface Reason {
  kind: ReasonKind
  text: string
}

/** What the coach would do with a free move. */
export interface Threat {
  san: string
  uci: string
  /** Moves to a forced mate, when there is one. */
  mate: number | null
  haul: Haul | null
}

export const list = (parts: string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`

const NUMBERS = ['no', 'a', 'two', 'three', 'four', 'five', 'six']
function pieces(set: PieceSymbol[]): string {
  const kinds = [...new Set(set)].sort((a, b) => VALUE[b] - VALUE[a])
  return list(
    kinds.map((k) => {
      const n = set.filter((x) => x === k).length
      return n === 1 ? `${k === 'q' ? 'the' : 'a'} ${PIECE_NAME[k]}` : `${NUMBERS[n] ?? n} ${PIECE_NAME[k]}s`
    }),
  )
}

/** "a knight", "a rook for a knight", "a new queen". With `owner`, a single piece becomes "your knight". */
export function haulText(h: Haul, owner?: string): string {
  if (h.promoted) return `a new ${PIECE_NAME[h.promoted]}`
  const won = owner && h.won.length === 1 ? `${owner} ${PIECE_NAME[h.won[0]]}` : pieces(h.won)
  return won + (h.lost.length ? ` for ${pieces(h.lost)}` : '')
}

const slides = (type: PieceSymbol, df: number, dr: number) =>
  type === 'q' || (type === 'r' && !(df && dr)) || (type === 'b' && !!(df && dr))

/** The enemy piece that a slider nails to its king, if any. */
function pinnedBy(chess: Chess, from: Square): Square | null {
  const p = chess.get(from)!
  const king = chess.findPiece({ type: 'k', color: other(p.color) })[0]
  const df = fileOf(king) - fileOf(from)
  const dr = rankOf(king) - rankOf(from)
  if (df && dr && Math.abs(df) !== Math.abs(dr)) return null
  if (!slides(p.type, df, dr)) return null
  let between: Square | null = null
  for (let i = 1; ; i++) {
    const sq = toSquare(fileOf(from) + Math.sign(df) * i, rankOf(from) + Math.sign(dr) * i)!
    if (sq === king) return between && chess.get(between)!.color !== p.color ? between : null
    if (!chess.get(sq)) continue
    if (between) return null
    between = sq
  }
}

/** Whether a piece is stuck in front of its own king. */
function isPinned(chess: Chess, sq: Square): boolean {
  const p = chess.get(sq)!
  const king = chess.findPiece({ type: 'k', color: p.color })[0]
  if (chess.isAttacked(king, other(p.color))) return false
  chess.remove(sq)
  const exposed = chess.isAttacked(king, other(p.color))
  chess.put(p, sq)
  return exposed
}

/** Enemy pieces worth attacking from `from`: the king, better pieces, and ones nobody protects. */
function targets(chess: Chess, from: Square): { square: Square; type: PieceSymbol }[] {
  const me = chess.get(from)!
  const out: { square: Square; type: PieceSymbol }[] = []
  for (const row of chess.board())
    for (const p of row) {
      if (!p || p.color === me.color || !chess.attackers(p.square, me.color).includes(from)) continue
      if (p.type === 'k' || VALUE[p.type] > VALUE[me.type] || !chess.attackers(p.square, p.color).length)
        out.push({ square: p.square, type: p.type })
    }
  return out.sort((a, b) => (b.type === 'k' ? 99 : VALUE[b.type]) - (a.type === 'k' ? 99 : VALUE[a.type]))
}

function isPassed(chess: Chess, sq: Square, color: Color): boolean {
  const dir = color === 'w' ? 1 : -1
  for (let r = rankOf(sq) + dir; r >= 0 && r < 8; r += dir)
    for (const f of [-1, 0, 1]) {
      const at = toSquare(fileOf(sq) + f, r)
      const p = at && chess.get(at)
      if (p && p.type === 'p' && (p.color !== color || f === 0)) return false
    }
  return true
}

const pawnsOnFile = (chess: Chess, file: number, color?: Color) =>
  Array.from({ length: 8 }, (_, r) => chess.get(toSquare(file, r)!)).some((p) => p?.type === 'p' && (!color || p.color === color))

const freeDiagonals = (chess: Chess, sq: Square) =>
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([df, dr]) => {
    const next = toSquare(fileOf(sq) + df, rankOf(sq) + dr)
    return next && !chess.get(next)
  }).length

const isEndgame = (chess: Chess) => {
  const men = chess.board().flat().filter((p) => p && p.type !== 'k' && p.type !== 'p')
  return men.reduce((n, p) => n + VALUE[p!.type], 0) <= 20
}
/** Steps from the four middle squares. */
const middle = (sq: Square) => Math.max(Math.abs(fileOf(sq) - 3.5), Math.abs(rankOf(sq) - 3.5))

/** How many squares a piece can move to, own pieces blocking. */
function reach(chess: Chess, from: Square): number {
  const p = chess.get(from)!
  let n = 0
  for (let i = 0; i < 64; i++) {
    const sq = toSquare(i % 8, i >> 3)!
    if (sq !== from && chess.get(sq)?.color !== p.color && chess.attackers(sq, p.color).includes(from)) n++
  }
  return n
}

export interface Context {
  /** The side the person plays. The coach has the other one. */
  you: Color
  /** Whose pieces are whose, for an onlooker. Without it, the coach is talking to you: "my" and "your". */
  names?: Record<Color, string>
  /** What the previous move captured, if anything. */
  taken?: Taken | null
  /** What the other side was threatening before this move. */
  threat?: Threat | null
  /** Moves to a forced mate for the side to move. */
  mate?: number | null
}

/**
 * Everything that can be shown to be true and useful about the first move of a line, most
 * important first. An empty list means there is nothing simple to say, and the coach must say so.
 */
export function reasons(fen: string, line: string[], ctx: Context): Reason[] {
  const chess = new Chess(fen)
  const me = chess.turn()
  const foe = other(me)
  const my = ctx.names?.[me] ?? (me === ctx.you ? 'your' : 'my')
  const their = ctx.names?.[foe] ?? (me === ctx.you ? 'my' : 'your')
  const wasCheck = chess.isCheck()
  const before = new Chess(fen)
  const m = playUci(chess, line[0])
  const after = chess.fen()
  const out: Reason[] = []
  const add = (kind: ReasonKind, text: string) => void out.push({ kind, text })
  const name = (t: PieceSymbol) => PIECE_NAME[t]
  const now = (m.promotion as PieceSymbol) ?? m.piece

  if (chess.isCheckmate()) return [{ kind: 'mate', text: 'is checkmate' }]
  if (ctx.mate && ctx.mate > 0)
    return [{ kind: 'mate', text: ctx.mate === 1 ? 'is checkmate' : `forces checkmate in ${ctx.mate} moves` }]

  const free = loosePieces(fen).map((l) => l.square)
  let won = haul(fen, line, me, ctx.taken)
  // Do not give a quiet move credit for a piece that was there for the taking anyway.
  if (won && !m.captured && !m.promotion && free.includes(won.square)) won = null
  const cost = haul(fen, line, foe)
  if (m.promotion && !cost) add('promotes', `turns the pawn into a ${name(now)}`)
  else if (won) {
    const text = haulText(won, their)
    const quick = won.sans.length <= 2 && m.captured
    add('wins', quick ? `wins ${text}` : `leads to winning ${text} (${won.sans.join(' ')})`)
  }

  // From here on, only claims that hold while the moved piece itself is safe.
  const inDanger = loosePieces(after)
  const safe = !inDanger.some((l) => l.square === m.to)
  const check = chess.isCheck()
  const hits = safe && !isPinned(chess, m.to) ? targets(chess, m.to) : []
  const already = new Set(before.get(m.from)?.type === now ? targets(before, m.from).map((t) => t.square) : [])
  const isFork = hits.length >= 2 && hits.some((t) => !already.has(t.square))
  if (isFork)
    add('fork', `attacks ${list(hits.slice(0, 3).map((t) => (t.type === 'k' ? `${their} king` : `${their} ${name(t.type)} on ${t.square}`)))} at the same time`)

  if (ctx.threat && !cost) {
    // The engine's line shows nothing is lost any more. Also make sure the threatened move itself is no longer good.
    const t = ctx.threat
    if (t.mate || t.haul) {
      let gone = true
      try {
        const c = new Chess(after)
        const again = playUci(c, t.uci)
        if (c.isCheckmate()) gone = false
        else if (again.captured && exchange(new Chess(after), again.to) > 0) gone = false
      } catch {
        // No longer legal, so certainly stopped.
      }
      if (gone) add('stops', `stops ${their} threat of ${t.san}${t.mate === 1 ? ' checkmate' : ''}`)
    }
  }

  if (wasCheck) add('escape', m.captured && !won ? `takes ${their} ${name(m.captured)} and gets out of check` : 'gets out of check')
  else {
    const passed = passTurn(fen)
    const wasInDanger = passed ? loosePieces(passed) : []
    const worst = (l: { gain: number }[]) => Math.max(0, ...l.map((x) => x.gain))
    if (wasInDanger.length && worst(inDanger) < worst(wasInDanger)) {
      if (safe && !m.captured && wasInDanger.some((l) => l.square === m.from)) add('saves', `moves ${my} ${name(m.piece)} out of danger`)
      const helped = wasInDanger.find(
        (l) =>
          l.square !== m.from &&
          !inDanger.some((d) => d.square === l.square) &&
          chess.attackers(l.square, foe).length > 0 &&
          chess.attackers(l.square, me).length > before.attackers(l.square, me).length,
      )
      if (helped) add('protects', `protects ${my} ${name(helped.type)} on ${helped.square}`)
    }
  }

  if (safe) {
    const pin = pinnedBy(chess, m.to)
    const had = before.get(m.from)?.type === now ? pinnedBy(before, m.from) : null
    if (pin && pin !== had && chess.get(pin)!.type !== 'p') add('pin', `pins ${their} ${name(chess.get(pin)!.type)} on ${pin} to the king`)
  }
  if (check && !isFork) add('check', 'gives check')

  if (m.captured && !won && !m.promotion && !wasCheck) {
    const back = line[1]?.slice(2, 4) === m.to
    if (ctx.taken?.square === m.to) add('retake', `takes back on ${m.to}`)
    else if (back)
      add('trade', m.piece === m.captured ? `trades ${name(m.piece)}s` : `${VALUE[m.piece] > VALUE[m.captured] ? 'gives up' : 'trades'} ${my} ${name(m.piece)} for ${their} ${name(m.captured)}`)
    else add('take', `takes ${their} ${name(m.captured)}${m.isEnPassant() ? '' : ` on ${m.to}`}`)
  }
  const passedOn = check ? null : passTurn(after)
  const next = passedOn && safe ? loosePieces(passedOn).filter((l) => !free.includes(l.square) && !hits.some((h) => isFork && h.square === l.square)) : []
  const prey = [...next].sort((a, b) => b.gain - a.gain)[0]
  if (prey) add('threaten', `threatens to take ${their} ${name(prey.type)} on ${prey.square}`)
  const fresh = hits.find((t) => t.type !== 'k' && !already.has(t.square))
  if (fresh && !isFork && fresh.square !== prey?.square) add('attack', `attacks ${their} ${name(fresh.type)} on ${fresh.square}`)

  if (m.isKingsideCastle() || m.isQueensideCastle()) add('castle', 'castles, getting the king off the middle files and the rook out of the corner')
  const home = me === 'w' ? '1' : '8'
  const early = Number(fen.split(' ')[5]) <= 15
  const homeSquares: Partial<Record<PieceSymbol, string>> = { n: 'bg', b: 'cf' }
  if (early && m.from[1] === home && m.to[1] !== home && homeSquares[m.piece]?.includes(m.from[0]))
    add('develop', `brings a ${name(m.piece)} into the game`)
  if (m.piece === 'p' && !m.promotion) {
    if (isPassed(chess, m.to, me)) {
      const left = me === 'w' ? 7 - rankOf(m.to) : rankOf(m.to)
      if (left <= 4) add('passed', `pushes a passed pawn, now ${left === 1 ? 'one step' : `${left} steps`} from promoting`)
    }
    if (early && ['d4', 'e4', 'd5', 'e5'].includes(m.to)) add('centre', 'puts a pawn in the centre')
    if (early)
      for (const f of ['c', 'f']) {
        const sq = `${f}${home}` as Square
        const b = chess.get(sq)
        if (b?.type === 'b' && b.color === me && !freeDiagonals(before, sq) && freeDiagonals(chess, sq))
          add('path', `opens a path for the bishop on ${sq}`)
      }
  }
  if (m.piece === 'r' && m.from[0] !== m.to[0] && !pawnsOnFile(chess, fileOf(m.to)) && pawnsOnFile(chess, fileOf(m.from)))
    add('file', `puts the rook on the open ${m.to[0]}-file`)
  if (m.piece === 'k' && !wasCheck && !m.isKingsideCastle() && !m.isQueensideCastle() && isEndgame(chess) && middle(m.to) < middle(m.from))
    add('king', 'brings the king closer to the middle, where it is strong in an endgame')
  if ('nbrq'.includes(m.piece) && !out.some((r) => r.kind === 'develop') && safe && !m.captured && !wasCheck) {
    const had = reach(before, m.from)
    const has = reach(chess, m.to)
    if (has >= had + 3) add('roam', `gives the ${name(m.piece)} more room, with ${has} squares to go to instead of ${had}`)
  }
  return out
}

/** Joins the best reasons into a sentence, or returns null when there are none. */
export function sentence(found: Reason[], most = 2): string | null {
  if (!found.length) return null
  const picked = ['mate', 'wins', 'promotes'].includes(found[0].kind) ? found.slice(0, 1) : found.slice(0, most)
  return `It ${list(picked.map((r) => r.text))}.`
}
