import { Chess } from 'chess.js'
import { describe, expect, it, vi } from 'vitest'
import { readBot } from '../src/bots/custom'
import { Coach } from '../src/coach/coach'
import { COACHES, coachBot, readCoach, type Help } from '../src/coach/coaches'
import { exchange, haul, loosePieces, passTurn } from '../src/coach/exchange'
import { judge, whyBad } from '../src/coach/explain'
import { reasons, sentence } from '../src/coach/reasons'
import { CUES, VOICES } from '../src/coach/voices'
import { DEFAULT_POSITION } from '../src/core/rules'
import type { MoveInput } from '../src/core/types'
import type { Engine, SearchRequest, SearchResult } from '../src/engine/engine'
import { game, play } from './helpers'

const kinds = (fen: string, line: string, ctx = {}) =>
  reasons(fen, line.split(' '), { you: fen.split(' ')[1] as 'w' | 'b', ...ctx }).map((r) => r.kind)
const text = (fen: string, line: string, ctx = {}) =>
  sentence(reasons(fen, line.split(' '), { you: fen.split(' ')[1] as 'w' | 'b', ...ctx }))

describe('counting exchanges', () => {
  it('knows a free piece from a protected one', () => {
    expect(exchange(new Chess('4k3/8/8/3p4/8/8/8/3RK3 w - - 0 1'), 'd5')).toBe(1)
    expect(exchange(new Chess('4k3/8/4p3/3p4/8/8/8/3RK3 w - - 0 1'), 'd5')).toBe(0)
    expect(exchange(new Chess('4k3/8/4p3/3p4/4P3/8/8/3RK3 w - - 0 1'), 'd5')).toBe(1)
    expect(exchange(new Chess('4k3/8/4p3/3n4/8/8/8/3RK3 w - - 0 1'), 'd5')).toBe(0)
  })
  it('does not count a pinned defender', () => {
    // The knight on c6 cannot take back, because the bishop pins it to the king.
    expect(loosePieces('4k3/8/2n5/1B2p3/8/5N2/8/4K3 w - - 0 1').map((l) => l.square)).toEqual(['c6', 'e5'])
  })
  it('cannot pass out of check', () => {
    expect(passTurn('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1')).toBeNull()
    expect(passTurn(DEFAULT_POSITION)).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1')
  })
  it('does not call a pawn won while it can be taken back', () => {
    const fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2'
    expect(haul(fen, ['e4d5', 'g8f6', 'g1f3'], 'w')).toBeNull()
  })
  it('counts a win only once the dust settles', () => {
    const fen = '4k3/8/4p3/3p4/8/8/8/3RK3 w - - 0 1'
    expect(haul(fen, ['d1d5', 'e6d5'], 'w')).toBeNull()
    expect(haul(fen, ['d1d5', 'e6d5'], 'b')).toMatchObject({ net: 4, won: ['r'], lost: ['p'] })
    // The line stops while the rook can still be taken, so nothing is claimed.
    expect(haul(fen, ['d1d5'], 'w')).toBeNull()
  })
})

describe('reasons', () => {
  it('names what a move does', () => {
    expect(text('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a8')).toBe('It is checkmate.')
    expect(text('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', 'd1d5 e8e7')).toBe('It wins my knight.')
    expect(text('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', 'd1d5 e8e7', { you: 'b' })).toBe('It wins your knight.')
    expect(kinds('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7 e8d7 c7a8')).toContain('fork')
    expect(kinds('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', 'f1b5 e8d7')).toContain('pin')
    expect(kinds('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'e1g1 g8f6')).toContain('castle')
    expect(kinds(DEFAULT_POSITION, 'e2e4 e7e5')).toEqual(['centre', 'path'])
    expect(kinds(DEFAULT_POSITION, 'g1f3 d7d5')).toEqual(['develop'])
    expect(text('8/3P4/8/8/8/k7/8/4K3 w - - 0 1', 'd7d8q a3b2')).toMatch(/turns the pawn into a queen/)
  })
  it('does not call it a fork when the forking piece is simply taken', () => {
    expect(kinds('r1b1k3/8/3q4/1N6/8/8/8/4K3 w - - 0 1', 'b5c7 d6c7')).not.toContain('fork')
  })
  it('gives a quiet move no credit for a piece that was hanging anyway', () => {
    expect(kinds('4k3/8/8/3n4/8/8/P7/3RK3 w - - 0 1', 'a2a3 e8e7 d1d5')).not.toContain('wins')
  })
  it('calls a recapture a recapture', () => {
    const fen = 'rnb1kbnr/ppp1pppp/8/3q4/8/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 3'
    const taken = { square: 'd5' as const, type: 'p' as const }
    expect(text(fen, 'c3d5 e8d8', { taken })).toBe('It wins my queen for a pawn.')
    const even = 'rnbqkb1r/ppp1pppp/5n2/3P4/8/2N5/PPPP1PPP/R1BQKBNR b KQkq - 0 3'
    expect(text(even, 'f6d5 c3d5 d8d5', { taken })).toMatch(/takes back on d5/)
  })
  it('says nothing when there is nothing simple to say', () => {
    expect(text('4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 20', 'h2h3 h7h6')).toBeNull()
  })
})

describe('explaining a mistake', () => {
  it('counts what your own move took, so an even swap is not called a loss', () => {
    const fen = 'r2qk3/8/8/8/8/8/3Q4/3RK3 w - - 0 1'
    const line = (score: number, pv: string) => ({ score, move: pv.split(' ')[0], pv: pv.split(' ') })
    const j = judge({
      fen, uci: 'd2d8', threat: null, taken: null,
      before: { best: line(900, 'e1e2 e8e7'), others: [], score: 900 },
      reply: line(0, 'a8d8 d1d8 e8d8'),
    })
    expect(whyBad(j, true)).not.toMatch(/wins|I win/)
  })
})

describe('coaches', () => {
  it('are complete', () => {
    for (const c of COACHES) {
      for (const cue of CUES) for (const l of VOICES[c.id][cue]) expect(l, `${c.id} ${cue}`).toBeTruthy()
      const b = coachBot(c.id, 900)
      expect(readBot(b)).toEqual({ ...b, about: '' })
    }
  })
  it('settings survive damage', () => {
    expect(readCoach(null)).toBeNull()
    expect(readCoach({ id: 'nobody', help: 'x' })).toEqual({ id: 'trickle', help: 'some' })
  })
})

/** An engine that knows only what it is told: a score and line for each position, by its last move. */
function fake(book: Record<string, [score: number, line: string][]>) {
  const asked: SearchRequest[] = []
  const engine = {
    search: vi.fn(async (r: SearchRequest): Promise<SearchResult> => {
      asked.push(r)
      const found = r.moves.length || r.startFen === DEFAULT_POSITION ? book[r.moves.at(-1) ?? ''] : undefined
      const lines = (found ?? []).map(([score, pv]) => ({ score, move: pv.split(' ')[0], pv: pv.split(' ') }))
      return { move: lines[0]?.move ?? null, score: lines[0]?.score ?? 0, candidates: [], lines }
    }),
    stop() {},
    dispose() {},
  }
  return { engine: engine as unknown as Engine, asked }
}
const mv = (s: string) => ({ from: s.slice(0, 2), to: s.slice(2, 4) }) as MoveInput
const settle = () => new Promise((r) => setTimeout(r, 20))

function lesson(help: Help, book: Parameters<typeof fake>[0], tc: Parameters<typeof game>[1] = null, played = '') {
  const g = game(undefined, tc)
  if (played) play(g, played)
  g.setCoach({ id: 'trickle', help })
  const f = fake(book)
  const coach = new Coach(g, 'w', () => f.engine, () => {})
  return { g, coach, ...f }
}
// After 1. e4 d5, the move 2. Qg4 hangs the queen to the bishop on c8.
const QUEEN = {
  e7e5: [[30, 'g1f3 b8c6'], [20, 'f1c4 g8f6']],
  d7d5: [[40, 'e4d5 d8d5'], [10, 'b1c3 d5e4']],
  d1g4: [[900, 'c8g4 b1c3 g8f6']],
  e4d5: [[-40, 'd8d5 b1c3']],
  a2a3: [[60, 'd5e4 b1c3']],
} satisfies Parameters<typeof fake>[0]

describe('a lesson', () => {
  it('holds back a blunder, says why, and lets you decide', async () => {
    for (const help of ['little', 'some', 'lots'] as const) {
      const { g, coach } = lesson(help, QUEEN, null, 'e2e4 d7d5')
      await coach.play(mv('d1g4'))
      expect(g.state.plies).toHaveLength(2)
      expect(coach.pending?.warning).toContain('Bxg4 wins your queen.')
      expect(coach.pending?.reply).toEqual({ from: 'c8', to: 'g4' })
      coach.takeBack()
      expect(coach.pending).toBeNull()
      expect(g.state.plies).toHaveLength(2)
      await coach.play(mv('d1g4'))
      coach.playAnyway()
      expect(g.state.plies.at(-1)!.san).toBe('Qg4')
      expect(coach.notes[0].text).toMatch(/Bxg4 wins your queen\. exd5 was better\./)
    }
  })
  it('does not name the better move while warning', async () => {
    const { coach } = lesson('lots', QUEEN, null, 'e2e4 d7d5')
    await coach.play(mv('d1g4'))
    expect(coach.pending!.warning).not.toContain('exd5')
  })
  it('lets good moves through at once', async () => {
    const { g, coach } = lesson('lots', QUEEN, null, 'e2e4 d7d5')
    await coach.play(mv('e4d5'))
    expect(g.state.plies).toHaveLength(3)
    expect(coach.visible[0]).toMatchObject({ label: 'Your move', tone: 'good' })
  })
  it('how much it says follows the help you chose, and Explain shows the rest', async () => {
    const { g, coach } = lesson('little', QUEEN, null, 'e2e4 d7d5')
    await coach.play(mv('a2a3'))
    expect(g.state.plies).toHaveLength(3)
    expect(coach.visible).toEqual([])
    expect(coach.hasMore).toBe(true)
    coach.reveal()
    expect(coach.visible).toHaveLength(1)
  })
  it('gives hints one step at a time', async () => {
    const { coach } = lesson('some', QUEEN, null, 'e2e4 d7d5')
    await coach.askHint()
    expect(coach.hint).toMatchObject({ step: 1 })
    expect(coach.hint!.text).not.toMatch(/e4|exd5/)
    await coach.askHint()
    expect(coach.hint).toMatchObject({ step: 2, piece: 'e4' })
    expect(coach.hint!.text).not.toContain('exd5')
    await coach.askHint()
    expect(coach.hint).toMatchObject({ step: 3, arrow: { from: 'e4', to: 'd5' } })
    await coach.askHint()
    expect(coach.hint!.step).toBe(3)
  })
  it('does not spend your last seconds on checking', async () => {
    const { g, coach, asked } = lesson('lots', QUEEN, { baseSec: 10, incSec: 0 })
    const before = asked.length
    await coach.play(mv('e2e4'))
    expect(g.state.plies).toHaveLength(1)
    expect(asked).toHaveLength(before)
  })
  it('drops a held move when the game moves on without it', async () => {
    const { g, coach } = lesson('some', QUEEN, null, 'e2e4 d7d5')
    await coach.play(mv('d1g4'))
    g.takeback(2)
    expect(coach.pending).toBeNull()
    await coach.play(mv('e2e4'))
    g.resign('w')
    coach.playAnyway()
    expect(g.over).toBe(true)
    expect(g.state.plies).toHaveLength(1)
  })
  it('explains its own move', async () => {
    const { g, coach } = lesson('some', { ...QUEEN, '': [[30, 'e2e4 e7e5']], e2e4: [[-30, 'e7e5 g1f3']] })
    await coach.play(mv('e2e4'))
    g.move(mv('e7e5'))
    await settle()
    expect(coach.visible.map((n) => n.text).join(' ')).toContain('I played e5. It puts a pawn in the centre and opens a path for the bishop on f8.')
  })
  it('ends with the move to learn from', async () => {
    const { g, coach } = lesson('little', QUEEN, null, 'e2e4 d7d5')
    await coach.play(mv('d1g4'))
    coach.playAnyway()
    g.resign('w')
    expect(coach.visible[0].text).toContain('The move to learn from is 2. Qg4. Bxg4 wins your queen. exd5 was better.')
  })
  it('lets you play on when its engine fails', async () => {
    const g = game()
    g.setCoach({ id: 'splash', help: 'lots' })
    const dead = { search: () => Promise.reject(new Error('x')), stop() {}, dispose() {} } as unknown as Engine
    const coach = new Coach(g, 'w', () => dead, () => {})
    await settle()
    expect(coach.broken).toBe(true)
    await coach.play(mv('e2e4'))
    expect(g.state.plies).toHaveLength(1)
  })
})
