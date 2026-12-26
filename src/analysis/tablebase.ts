import { checkFen } from '../core/rules'
import { colorName, other, type Color } from '../core/types'
import { load, save } from '../storage/local'

/**
 * The endgame tablebase: exact results for positions with few pieces left.
 * The numbers come from the free Lichess tablebase (https://tablebase.lichess.ovh). Nothing here is needed to play,
 * so when the service cannot be reached the rest of the app carries on as before.
 */

export type TbCategory = 'win' | 'crown' | 'draw' | 'blessed-loss' | 'loss' | 'unknown'

export interface TbMove {
  uci: string
  san: string
  /** The result for the opponent after this move, as the tablebase gives it. */
  category: TbCategory
  /** Plies until the next capture or pawn move. */
  dtz: number | null
  /** Plies until mate, when the tablebase knows it. Negative when the opponent is the one mated. */
  dtm: number | null
  checkmate: boolean
}

export interface TablebaseResult {
  /** The position that was asked about. */
  fen: string
  /** From the point of view of the side to move. */
  category: TbCategory
  dtz: number | null
  dtm: number | null
  checkmate: boolean
  stalemate: boolean
  insufficientMaterial: boolean
  /** Best moves first, as the tablebase gives them. At most MOVE_LIMIT are kept. */
  moves: TbMove[]
}

/** Every position with this many pieces or fewer is in the tablebase. */
export const TB_MAX_PIECES = 7
const MOVE_LIMIT = 4
const ENDPOINT = 'https://tablebase.lichess.ovh/standard'
const CACHE_KEY = 'tablebase'
const CACHE_LIMIT = 250
/** After a failure, wait this long before asking again, so an offline device is not hammered. */
const COOL_OFF = 20_000

const CATEGORIES: TbCategory[] = ['win', 'crown', 'draw', 'blessed-loss', 'loss', 'unknown']
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const num = (v: unknown) => (isNum(v) ? v : null)

/** The pieces on the board, counted from the placement part of a FEN. */
export function pieceCount(fen: string): number {
  return (fen.split(' ')[0].match(/[a-zA-Z]/g) ?? []).length
}

/** The FEN to ask the tablebase about, or null when the position is not one it can answer. */
export function tablebaseFen(fen: string): string | null {
  if (pieceCount(fen) > TB_MAX_PIECES) return null
  const checked = checkFen(fen)
  return checked.ok ? checked.fen : null
}

function readMove(raw: unknown): TbMove | null {
  if (!raw || typeof raw !== 'object') return null
  const m = raw as Record<string, unknown>
  if (typeof m.uci !== 'string' || typeof m.san !== 'string') return null
  return {
    uci: m.uci,
    san: m.san,
    category: CATEGORIES.includes(m.category as TbCategory) ? (m.category as TbCategory) : 'unknown',
    dtz: num(m.dtz),
    dtm: num(m.dtm),
    checkmate: m.checkmate === true,
  }
}

/** Reads what the tablebase sent back. Anything unexpected gives null, never a guess. */
export function parseTablebase(fen: string, raw: unknown): TablebaseResult | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (!CATEGORIES.includes(r.category as TbCategory)) return null
  const moves = Array.isArray(r.moves) ? r.moves.map(readMove).filter((m): m is TbMove => m !== null) : []
  return {
    fen,
    category: r.category as TbCategory,
    dtz: num(r.dtz),
    dtm: num(r.dtm),
    checkmate: r.checkmate === true,
    stalemate: r.stalemate === true,
    insufficientMaterial: r.insufficient_material === true,
    moves: moves.slice(0, MOVE_LIMIT),
  }
}

const plausible = (v: unknown): v is TablebaseResult => {
  if (!v || typeof v !== 'object') return false
  const r = v as TablebaseResult
  return typeof r.fen === 'string' && CATEGORIES.includes(r.category) && Array.isArray(r.moves)
}

let cache: Record<string, TablebaseResult> = prune(load<Record<string, TablebaseResult>>(CACHE_KEY))
let blockedUntil = 0
const inflight = new Map<string, Promise<TablebaseResult | null>>()

/** Keeps only the most recent entries, so old positions do not fill the phone's storage. */
function prune(raw: unknown): Record<string, TablebaseResult> {
  if (!raw || typeof raw !== 'object') return {}
  const entries = Object.entries(raw as Record<string, unknown>).filter(([, v]) => plausible(v)) as [string, TablebaseResult][]
  return Object.fromEntries(entries.slice(-CACHE_LIMIT))
}

function keep(fen: string, result: TablebaseResult) {
  cache = prune({ ...cache, [fen]: result })
  save(CACHE_KEY, cache)
}

export const cachedTablebase = (fen: string): TablebaseResult | null => cache[fen] ?? null

/** Asks the tablebase about a position. Gives null when it cannot be reached, and never throws. */
export function askTablebase(fen: string): Promise<TablebaseResult | null> {
  const key = tablebaseFen(fen)
  if (!key) return Promise.resolve(null)
  const hit = cache[key]
  if (hit) return Promise.resolve(hit)
  if (Date.now() < blockedUntil) return Promise.resolve(null)
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(null)
  const started = inflight.get(key)
  if (started) return started

  const ask = (async () => {
    try {
      const res = await fetch(`${ENDPOINT}?fen=${encodeURIComponent(key)}`, { headers: { Accept: 'application/json' } })
      if (!res.ok) {
        // 400 is a position the tablebase will not take. Busy or broken services get a rest.
        if (res.status !== 400) blockedUntil = Date.now() + (res.status === 429 ? 60_000 : COOL_OFF)
        return null
      }
      const result = parseTablebase(key, await res.json())
      if (result) keep(key, result)
      return result
    } catch {
      blockedUntil = Date.now() + COOL_OFF
      return null
    } finally {
      inflight.delete(key)
    }
  })()
  inflight.set(key, ask)
  return ask
}

const sideOf = (fen: string): Color => (fen.split(' ')[1] === 'b' ? 'b' : 'w')

/** How many moves by the winner it takes to mate, from a count of plies. */
const mates = (dtm: number) => Math.max(1, Math.ceil(Math.abs(dtm) / 2))

/**
 * The result in a sentence: "White wins with best play. Mate in 9." or "Draw with best play."
 * The tablebase speaks for the side to move, so this turns that round for the reader.
 */
export function verdict(fen: string, r: TablebaseResult): string {
  const toMove = sideOf(fen)
  const them = colorName(other(toMove))
  const me = colorName(toMove)
  if (r.checkmate) return `${them} wins by checkmate.`
  if (r.stalemate) return 'Stalemate. The game is a draw.'
  switch (r.category) {
    case 'win':
      return r.dtm === null ? `${me} wins with best play.` : `${me} wins with best play. Mate in ${mates(r.dtm)}.`
    case 'loss':
      return r.dtm === null ? `${them} wins with best play.` : `${them} wins with best play. Mate in ${mates(r.dtm)}.`
    case 'crown':
      return `${me} wins with best play, but only by ignoring the fifty-move rule.`
    case 'blessed-loss':
      return `${them} wins with best play, but ${me} can claim a draw by the fifty-move rule.`
    case 'draw':
      return r.insufficientMaterial ? 'Draw. There is not enough material to checkmate.' : 'Draw with best play.'
    default:
      return 'The tablebase has no answer for this position.'
  }
}

/**
 * What a single move does for the side about to play it.
 * The tablebase describes the position the move leads to, which is the opponent's, so the words turn it round.
 */
export function moveNote(m: TbMove): string {
  if (m.checkmate) return 'checkmate'
  switch (m.category) {
    case 'loss':
      return m.dtm === null ? 'wins' : `mate in ${mates(m.dtm)}`
    case 'blessed-loss':
      return 'wins, except by the fifty-move rule'
    case 'draw':
      return 'draws'
    case 'win':
      return m.dtm === null ? 'loses' : `mate against you in ${mates(m.dtm)}`
    case 'crown':
      return 'loses, except by the fifty-move rule'
    default:
      return 'unclear'
  }
}
