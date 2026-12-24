import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import type { Game } from '../src/core/game'
import { cannotMate, checkFen, DEFAULT_POSITION, legalDests } from '../src/core/rules'
import { game, play } from './helpers'

describe('move generation matches published perft counts', () => {
  it.each([
    [DEFAULT_POSITION, 4, 197_281],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97_862],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43_238],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9_467],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62_379],
  ])('%s', (fen, depth, nodes) => {
    expect(new Chess(fen).perft(depth)).toBe(nodes)
  }, 60_000)
})

describe('special moves', () => {
  it('castles both ways', () => {
    const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'
    const g = play(game(fen), 'e1g1 e8c8')
    expect(g.state.plies.map((p) => p.san)).toEqual(['O-O', 'O-O-O'])
    expect(g.fen.split(' ')[0]).toBe('2kr3r/8/8/8/8/8/8/R4RK1')
  })
  it('refuses castling through or out of check, or after the king moved', () => {
    expect(legalDests('4k3/8/8/8/8/8/5r2/R3K2R w KQ - 0 1').get('e1')).not.toContain('g1')
    expect(legalDests('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1').get('e1')).not.toContain('g1')
    expect(legalDests('4k3/8/8/8/8/8/4r3/R3K2R w KQ - 0 1').get('e1')?.sort()).toEqual(['d1', 'e2', 'f1'])
    const g = play(game('4k2r/8/8/8/8/8/8/R3K2R w KQ - 0 1'), 'e1e2 e8e7 e2e1 e7e8')
    expect(legalDests(g.fen).get('e1')).not.toContain('c1')
  })
  it('allows en passant only straight away', () => {
    const g = play(game(), 'e2e4 a7a6 e4e5 d7d5')
    expect(g.move({ from: 'e5', to: 'd6' })).toMatchObject({ san: 'exd6', captured: 'p' })
    const late = play(game(), 'e2e4 a7a6 e4e5 d7d5 h2h3 h7h6')
    expect(late.move({ from: 'e5', to: 'd6' })).toBeNull()
  })
  it('refuses en passant that would expose the king', () => {
    expect(legalDests('8/8/8/K2pP2r/8/8/8/7k w - d6 0 1').get('e5')).toEqual(['e6'])
  })
  it('promotes to any piece and refuses a missing or silly choice', () => {
    const fen = '8/P6k/8/8/8/8/8/K7 w - - 0 1'
    for (const p of ['q', 'r', 'b', 'n'] as const)
      expect(game(fen).move({ from: 'a7', to: 'a8', promotion: p })?.promotion).toBe(p)
    expect(game(fen).move({ from: 'a7', to: 'a8' })).toBeNull()
    expect(game(fen).move({ from: 'a7', to: 'a8', promotion: 'k' as never })).toBeNull()
  })
  it('refuses illegal moves without changing anything', () => {
    const g = game()
    const before = g.state
    expect(g.move({ from: 'e2', to: 'e5' })).toBeNull()
    expect(g.move({ from: 'e7', to: 'e5' })).toBeNull()
    expect(g.state).toBe(before)
  })
})

describe('game endings', () => {
  const result = (g: Game) => g.state.result
  it('checkmate', () =>
    expect(result(play(game(), 'f2f3 e7e5 g2g4 d8h4'))).toEqual({ winner: 'b', reason: 'checkmate' }))
  it('stalemate', () =>
    expect(result(play(game('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1'), 'f1f7'))).toEqual({ winner: null, reason: 'stalemate' }))
  it('threefold repetition, on the third time and not the second', () => {
    const g = play(game(), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1')
    expect(result(g)).toBeNull()
    play(g, 'f6g8')
    expect(result(g)?.reason).toBe('repetition')
  })
  it('repetition counts castling rights as part of the position', () => {
    const g = play(game('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'e1e2 e8e7 e2e1 e7e8 e1e2 e8e7 e2e1 e7e8')
    expect(result(g)).toBeNull()
  })
  it('repetition is forgotten after a takeback', () => {
    const g = play(game(), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1')
    g.takeback(4)
    play(g, 'f6g8 g1f3 g8f6 f3g1')
    expect(result(g)).toBeNull()
    play(g, 'f6g8')
    expect(result(g)?.reason).toBe('repetition')
  })
  it('fifty-move rule', () => {
    expect(result(play(game('7k/8/8/8/8/8/8/K6R w - - 98 80'), 'a1a2'))).toBeNull()
    expect(result(play(game('7k/8/8/8/8/8/8/K5R1 w - - 99 80'), 'a1a2'))?.reason).toBe('fifty-moves')
  })
  it('checkmate on the fiftieth move still wins', () =>
    expect(result(play(game('7k/8/6K1/8/8/8/8/R7 w - - 99 80'), 'a1a8'))?.reason).toBe('checkmate'))
  it('insufficient material', () => {
    expect(result(play(game('7k/8/8/8/8/8/1p6/K1B5 w - - 0 1'), 'a1b2'))?.reason).toBe('insufficient-material')
    expect(result(play(game('7k/8/8/8/8/8/1p6/K1R5 w - - 0 1'), 'a1b2'))).toBeNull()
  })
  it('resignation, draw by agreement, and nothing after the end', () => {
    const g = game()
    g.resign('w')
    expect(result(g)).toEqual({ winner: 'b', reason: 'resignation' })
    expect(g.move({ from: 'e2', to: 'e4' })).toBeNull()
    g.resign('b')
    expect(result(g)?.winner).toBe('b')
    const d = play(game(), 'e2e4')
    d.offer('draw', 'b')
    d.answerOffer(true)
    expect(result(d)?.reason).toBe('agreement')
  })
  it('a move turns down an open draw offer', () => {
    const g = play(game(), 'e2e4')
    g.offer('draw', 'w')
    play(g, 'e7e5')
    expect(g.state.offer).toBeNull()
    expect(result(g)).toBeNull()
  })
})

describe('mating chances when a flag falls', () => {
  it.each([
    ['7k/8/8/8/8/8/8/K7 w - - 0 1', true],
    ['7k/7p/8/8/8/8/8/KN6 w - - 0 1', false],
    ['7k/8/8/8/8/8/8/KN5q w - - 0 1', true],
    ['7k/8/8/8/8/8/8/KNN5 w - - 0 1', false],
    ['7k/8/8/8/8/8/8/KB5r w - - 0 1', true],
    ['7k/7p/8/8/8/8/8/KB6 w - - 0 1', false],
    ['6bk/8/8/8/8/8/8/KB6 w - - 0 1', true],
    ['5b1k/8/8/8/8/8/8/KB6 w - - 0 1', false],
    ['7k/8/8/8/8/8/P7/K7 w - - 0 1', false],
  ])('%s', (fen, cannot) => expect(cannotMate(new Chess(fen), 'w')).toBe(cannot))
})

describe('FEN checking', () => {
  it('accepts normal and shortened FENs', () => {
    expect(checkFen(DEFAULT_POSITION)).toEqual({ ok: true, fen: DEFAULT_POSITION })
    expect(checkFen('  7k/8/8/8/8/8/8/K6R  b ').ok).toBe(true)
  })
  it.each([
    'hello',
    '',
    '8/8/8/8/8/8/8/8 w - - 0 1',
    'kk6/8/8/8/8/8/8/K7 w - - 0 1',
    'P6k/8/8/8/8/8/8/K7 w - - 0 1',
    'rnbqkbnr/ppppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    // Black is in check but it is White to move
    '7k/8/8/8/8/8/8/K6R w - - 0 1',
  ])('refuses "%s"', (fen) => expect(checkFen(fen).ok).toBe(false))
  it('drops impossible castling rights', () => {
    const r = checkFen('4k3/8/8/8/8/8/8/4K2R w KQkq - 0 1')
    expect(r.ok && r.fen.split(' ')[2]).toBe('K')
  })
})
