import { Chess, DEFAULT_POSITION, validateFen } from 'chess.js'
import { other, type BoardMap, type Color, type MoveInput, type PieceSymbol, type Square } from './types'

export { DEFAULT_POSITION }

export type EndReason =
  | 'checkmate'
  | 'stalemate'
  | 'repetition'
  | 'fifty-moves'
  | 'insufficient-material'
  | 'timeout'
  | 'timeout-vs-insufficient'
  | 'resignation'
  | 'agreement'

export interface GameResult {
  winner: Color | null
  reason: EndReason
}

/** The result dictated by the rules for the current position, or null if play continues. */
export function resultOnBoard(chess: Chess): GameResult | null {
  // Checkmate comes first: a mating move ends the game even if it is also the 50th quiet move.
  if (chess.isCheckmate()) return { winner: other(chess.turn()), reason: 'checkmate' }
  if (chess.isStalemate()) return { winner: null, reason: 'stalemate' }
  if (chess.isInsufficientMaterial()) return { winner: null, reason: 'insufficient-material' }
  if (chess.isThreefoldRepetition()) return { winner: null, reason: 'repetition' }
  if (chess.isDrawByFiftyMoves()) return { winner: null, reason: 'fifty-moves' }
  return null
}

/**
 * Whether `color` could not possibly give checkmate, whatever the opponent does.
 * Used when the opponent's flag falls: no way to mate means a draw, not a win.
 */
export function cannotMate(chess: Chess, color: Color): boolean {
  const mine: { type: string; dark: boolean }[] = []
  const theirs: { type: string; dark: boolean }[] = []
  for (const row of chess.board())
    for (const p of row) {
      if (!p || p.type === 'k') continue
      ;(p.color === color ? mine : theirs).push({
        type: p.type,
        dark: chess.squareColor(p.square) === 'dark',
      })
    }
  if (mine.length === 0) return true
  if (mine.some((p) => p.type === 'p' || p.type === 'r' || p.type === 'q')) return false
  if (mine.some((p) => p.type === 'n'))
    // A lone knight can only mate if an enemy piece other than a queen blocks its own king in.
    return mine.length === 1 && theirs.every((p) => p.type === 'q')
  // Only bishops left. They need help from a pawn, a knight, or a bishop on the other colour.
  const all = [...mine, ...theirs]
  const bishops = all.filter((p) => p.type === 'b')
  const oneColour = bishops.every((b) => b.dark === bishops[0].dark)
  return oneColour && !all.some((p) => p.type === 'p' || p.type === 'n')
}

export type FenCheck = { ok: true; fen: string } | { ok: false; error: string }

/** Checks a FEN is well formed AND a position that can actually be played on from. */
export function checkFen(input: string): FenCheck {
  const parts = input.trim().split(/\s+/)
  if (parts.length < 1 || !parts[0].includes('/'))
    return { ok: false, error: 'That does not look like a FEN. It should start with 8 rows separated by "/".' }
  // Many sites share shortened FENs. Fill in the usual defaults for missing fields.
  const defaults = ['', 'w', '-', '-', '0', '1']
  const full = defaults.map((d, i) => parts[i] ?? d)
  if (parts.length > 6) return { ok: false, error: 'This FEN has too many parts. It should have 6 at most.' }

  const syntax = validateFen(full.join(' '))
  if (!syntax.ok) return { ok: false, error: `This FEN is not valid: ${plainFenError(syntax.error)}` }

  let chess: Chess
  try {
    chess = new Chess(full.join(' '))
  } catch {
    return { ok: false, error: 'This FEN is not a playable position.' }
  }

  // More than a full set cannot come up in a game, and the engine has no room for it.
  const count = (letters: RegExp) => (parts[0].match(letters) ?? []).length
  if (count(/[A-Z]/g) > 16 || count(/[a-z]/g) > 16) return { ok: false, error: 'Impossible position: a side can have 16 pieces at most.' }
  if (count(/P/g) > 8 || count(/p/g) > 8) return { ok: false, error: 'Impossible position: a side can have 8 pawns at most.' }

  const waiting = other(chess.turn())
  const king = chess.findPiece({ type: 'k', color: waiting })[0]
  if (king && chess.isAttacked(king, chess.turn()))
    return { ok: false, error: 'Impossible position: the side that just moved left its king in check.' }

  for (const c of ['w', 'b'] as const) {
    const r = c === 'w' ? 1 : 8
    const has = (sq: string, type: string) => {
      const p = chess.get(sq as Square)
      return p?.color === c && p.type === type
    }
    const rights = chess.getCastlingRights(c)
    // Drop castling rights the pieces contradict, instead of allowing an illegal castle later.
    chess.setCastlingRights(c, {
      k: rights.k && has(`e${r}`, 'k') && has(`h${r}`, 'r'),
      q: rights.q && has(`e${r}`, 'k') && has(`a${r}`, 'r'),
    })
  }
  return { ok: true, fen: chess.fen() }
}

function plainFenError(e = 'unknown problem') {
  return e.replace(/^Invalid FEN:\s*/i, '').replace(/\.?$/, '.')
}

export function boardMap(fen: string): BoardMap {
  const map: BoardMap = {}
  fen
    .split(' ')[0]
    .split('/')
    .forEach((row, r) => {
      let f = 0
      for (const ch of row) {
        if (ch >= '1' && ch <= '8') f += Number(ch)
        else {
          const type = ch.toLowerCase() as PieceSymbol
          map[`${'abcdefgh'[f]}${8 - r}` as Square] = { color: ch === type ? 'b' : 'w', type }
          f++
        }
      }
    })
  return map
}

/** First lessons show boards without kings, which chess.js accepts only when told not to look. */
const anyBoard = (fen: string) => new Chess(fen, { skipValidation: true })

export function kingInCheck(fen: string): Square | null {
  const chess = anyBoard(fen)
  return chess.isCheck() ? chess.findPiece({ type: 'k', color: chess.turn() })[0] : null
}

/** Legal destinations for every piece of the side to move. */
export function legalDests(fen: string): Map<Square, Square[]> {
  const out = new Map<Square, Square[]>()
  for (const m of anyBoard(fen).moves({ verbose: true })) {
    const list = out.get(m.from) ?? []
    if (!list.includes(m.to)) list.push(m.to)
    out.set(m.from, list)
  }
  return out
}

export function isPromotion(board: BoardMap, { from, to }: MoveInput): boolean {
  return board[from]?.type === 'p' && (to[1] === '8' || to[1] === '1')
}
