import { afterEach, describe, expect, it, vi } from 'vitest'
import { askTablebase, cachedTablebase, moveNote, parseTablebase, pieceCount, tablebaseFen, verdict, type TbMove } from '../src/analysis/tablebase'

vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} })

const KQK = '4k3/8/8/8/8/8/8/3QK3 w - - 0 1'
/** A position with eight pieces: one too many for the tablebase. */
const EIGHT = '4k3/8/8/8/8/8/PP4PP/3QK1N1 w - - 0 1'

/** The same answer the tablebase gave for KQK when this was written. */
const answer = (patch: Record<string, unknown> = {}) => ({
  checkmate: false,
  stalemate: false,
  variant_win: false,
  variant_loss: false,
  insufficient_material: false,
  dtz: 15,
  precise_dtz: 15,
  dtm: 15,
  dtw: null,
  dtc: null,
  category: 'win',
  moves: [
    { uci: 'd1d5', san: 'Qd5', category: 'loss', dtz: -14, dtm: -14, checkmate: false },
    { uci: 'd1d6', san: 'Qd6', category: 'loss', dtz: -14, dtm: -14, checkmate: false },
    { uci: 'd1a4', san: 'Qa4+', category: 'loss', dtz: -14, dtm: -14, checkmate: false },
    { uci: 'd1d1', san: 'Qd1', category: 'loss', dtz: -14, dtm: null, checkmate: false },
    { uci: 'd1d2', san: 'Qd2', category: 'loss', dtz: -14, dtm: -14, checkmate: false },
  ],
  ...patch,
})

const move = (patch: Partial<TbMove> = {}): TbMove => ({ uci: 'd1d5', san: 'Qd5', category: 'loss', dtz: -14, dtm: -14, checkmate: false, ...patch })

afterEach(() => vi.unstubAllGlobals())

describe('when the tablebase can help', () => {
  it('counts the pieces on the board', () => {
    expect(pieceCount(KQK)).toBe(3)
    expect(pieceCount('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBe(32)
    expect(pieceCount('8/8/8/8/8/8/8/8 w - - 0 1')).toBe(0)
  })
  it('takes positions with seven pieces or fewer, and turns the rest away', () => {
    expect(tablebaseFen(KQK)).toBe(KQK)
    expect(tablebaseFen(EIGHT)).toBeNull()
    // A board without kings is not a chess position, so there is nothing to look up.
    expect(tablebaseFen('8/8/8/8/8/8/8/3Q4 w - - 0 1')).toBeNull()
    expect(tablebaseFen('not a fen')).toBeNull()
  })
})

describe('reading the answer', () => {
  it('keeps the result and the first few moves', () => {
    const r = parseTablebase(KQK, answer())!
    expect(r).toMatchObject({ fen: KQK, category: 'win', dtz: 15, dtm: 15, checkmate: false, stalemate: false, insufficientMaterial: false })
    expect(r.moves.map((m) => m.san)).toEqual(['Qd5', 'Qd6', 'Qa4+', 'Qd1'])
    expect(r.moves[0]).toMatchObject({ uci: 'd1d5', category: 'loss', dtz: -14, dtm: -14 })
  })
  it('refuses anything it does not understand instead of guessing', () => {
    expect(parseTablebase(KQK, null)).toBeNull()
    expect(parseTablebase(KQK, 'win')).toBeNull()
    expect(parseTablebase(KQK, answer({ category: 'maybe' }))).toBeNull()
    expect(parseTablebase(KQK, { category: 'draw', moves: 'none' })?.moves).toEqual([])
    expect(parseTablebase(KQK, { category: 'draw', moves: [{ uci: 'a1a2' }, 7, null] })?.moves).toEqual([])
  })
})

describe('saying it in plain words', () => {
  const read = (patch: Record<string, unknown>) => parseTablebase(KQK, answer(patch))!

  it('tells who wins, and how far off mate is', () => {
    expect(verdict(KQK, read({}))).toBe('White wins with best play. Mate in 8.')
    expect(verdict(KQK, read({ dtm: null }))).toBe('White wins with best play.')
    expect(verdict(KQK, read({ dtm: 8 }))).toBe('White wins with best play. Mate in 4.')
    // Black to move in the same position: the tablebase speaks for Black, the reader hears about White.
    const black = '4k3/8/8/8/8/8/8/3QK3 b - - 0 1'
    expect(verdict(black, parseTablebase(black, answer({ category: 'loss', dtm: -15 }))!)).toBe('White wins with best play. Mate in 8.')
  })
  it('calls a draw a draw', () => {
    expect(verdict(KQK, read({ category: 'draw', dtm: 0 }))).toBe('Draw with best play.')
    expect(verdict(KQK, read({ category: 'draw', dtm: 0, insufficient_material: true }))).toBe('Draw. There is not enough material to checkmate.')
  })
  it('knows when the game is already over', () => {
    const mated = '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'
    expect(verdict(mated, parseTablebase(mated, answer({ category: 'loss', checkmate: true, dtm: null }))!)).toBe('White wins by checkmate.')
    const stuck = '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1'
    expect(verdict(stuck, parseTablebase(stuck, answer({ category: 'draw', stalemate: true, dtm: 0 }))!)).toBe('Stalemate. The game is a draw.')
  })
  it('warns when only the fifty-move rule saves the losing side', () => {
    expect(verdict(KQK, read({ category: 'crown', dtm: null }))).toBe('White wins with best play, but only by ignoring the fifty-move rule.')
    expect(verdict(KQK, read({ category: 'blessed-loss', dtm: null }))).toBe('Black wins with best play, but White can claim a draw by the fifty-move rule.')
  })
  it('describes each move from the side that plays it', () => {
    expect(moveNote(move({ checkmate: true }))).toBe('checkmate')
    expect(moveNote(move({ category: 'loss', dtm: -14 }))).toBe('mate in 7')
    expect(moveNote(move({ category: 'loss', dtm: null }))).toBe('wins')
    expect(moveNote(move({ category: 'blessed-loss' }))).toBe('wins, except by the fifty-move rule')
    expect(moveNote(move({ category: 'draw' }))).toBe('draws')
    expect(moveNote(move({ category: 'win', dtm: 10 }))).toBe('mate against you in 5')
    expect(moveNote(move({ category: 'win', dtm: null }))).toBe('loses')
    expect(moveNote(move({ category: 'crown' }))).toBe('loses, except by the fifty-move rule')
    expect(moveNote(move({ category: 'unknown' }))).toBe('unclear')
  })
})

describe('asking for an answer', () => {
  it('does not touch the network for a position it cannot answer', async () => {
    const fetch = vi.fn(async (_url: string) => ({ ok: true, status: 200, json: async () => answer() }))
    vi.stubGlobal('fetch', fetch)
    expect(await askTablebase(EIGHT)).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })
  it('asks once, then remembers the answer', async () => {
    const fen = '4k3/8/8/8/8/8/8/4K2R w - - 0 1'
    const fetch = vi.fn(async (_url: string) => ({ ok: true, status: 200, json: async () => answer({ category: 'draw', dtm: 0 }) }))
    vi.stubGlobal('fetch', fetch)
    const first = await askTablebase(fen)
    expect(first?.category).toBe('draw')
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(String(fetch.mock.calls[0][0])).toContain(encodeURIComponent(fen))
    expect(cachedTablebase(fen)).toEqual(first)
    expect(await askTablebase(fen)).toEqual(first)
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('gives nothing for a position the service turns down', async () => {
    const fen = '4k3/8/8/8/8/8/8/4K2B w - - 0 1'
    const fetch = vi.fn(async (_url: string) => ({ ok: false, status: 400, json: async () => ({}) }))
    vi.stubGlobal('fetch', fetch)
    expect(await askTablebase(fen)).toBeNull()
    expect(cachedTablebase(fen)).toBeNull()
    // A turned-down position is not the service's fault, so the next one is still asked about.
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('gives nothing, and no error, when the service cannot be reached', async () => {
    const fen = '4k3/8/8/8/8/8/8/4K2N w - - 0 1'
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await askTablebase(fen)).toBeNull()
    expect(cachedTablebase(fen)).toBeNull()
  })
})
