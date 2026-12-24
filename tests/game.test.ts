import { describe, expect, it } from 'vitest'
import { Game } from '../src/core/game'
import { capturedBy, materialBalance } from '../src/core/material'
import { exportPgn, importPgn, looksLikeFen, splitPgn } from '../src/core/pgn'
import { applyPremoves, castlingAfter, premoveDests } from '../src/core/premove'
import { boardMap, DEFAULT_POSITION } from '../src/core/rules'
import { game, play } from './helpers'

const TC = { baseSec: 60, incSec: 2 }

describe('clocks in a game', () => {
  it("starts after White's first move, which is free", () => {
    const g = game(undefined, TC)
    expect(g.timeLeft('w', 1e9)).toBe(60_000)
    play(g, 'e2e4', 1000)
    expect(g.timeLeft('w', 5000)).toBe(60_000)
    expect(g.timeLeft('b', 5000)).toBe(56_000)
    play(g, 'e7e5', 11_000)
    expect(g.timeLeft('b', 99_000)).toBe(52_000)
  })
  it('loses on time, and a move sent too late does not count', () => {
    const g = play(game(undefined, TC), 'e2e4', 0)
    expect(g.move({ from: 'e7', to: 'e5' }, 60_000)).toBeNull()
    expect(g.state.result).toEqual({ winner: 'w', reason: 'timeout' })
    expect(g.state.plies).toHaveLength(1)
  })
  it('draws on time against a bare king', () => {
    const g = play(game('7k/8/8/8/8/8/7r/K7 w - - 0 1', TC), 'a1b1', 0)
    g.checkFlag(60_000)
    expect(g.state.result).toEqual({ winner: null, reason: 'timeout-vs-insufficient' })
  })
  it('stops when the game ends', () => {
    const g = play(game(undefined, TC), 'f2f3 e7e5 g2g4 d8h4', 1000)
    expect(g.timeLeft('w', 1e9)).toBe(g.timeLeft('w', 2000))
  })
  it('gives the time back on a takeback', () => {
    const g = play(game(undefined, TC), 'e2e4', 0)
    play(g, 'e7e5', 5000)
    play(g, 'g1f3', 20_000)
    g.takeback(1, 21_000)
    expect(g.turn).toBe('w')
    expect(g.timeLeft('w', 21_000)).toBe(60_000)
    expect(g.timeLeft('b', 21_000)).toBe(57_000)
    g.takeback(99, 22_000)
    expect(g.fen).toBe(DEFAULT_POSITION)
    expect(g.timeLeft('w', 1e9)).toBe(60_000)
  })
  it('pauses and resumes', () => {
    const g = play(game(undefined, TC), 'e2e4', 0)
    g.pause(10_000)
    expect(g.move({ from: 'e7', to: 'e5' }, 11_000)).toBeNull()
    g.resume(500_000)
    expect(g.timeLeft('b', 501_000)).toBe(49_000)
  })
})

describe('saving', () => {
  it('restores moves, clocks and repetition history', () => {
    const g = play(game(undefined, TC), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1', 0)
    const saved = JSON.parse(JSON.stringify(g.snapshot(10_000)))
    const r = Game.restore(saved)
    expect(r.state.paused).toBe(true)
    r.resume(1e6)
    expect(r.timeLeft('b', 1e6)).toBe(g.timeLeft('b', 10_000))
    play(r, 'f6g8', 1e6)
    expect(r.state.result?.reason).toBe('repetition')
  })
  it('refuses a tampered save', () => {
    const saved = structuredClone(play(game(), 'e2e4').snapshot())
    saved.plies[0].to = 'e7'
    expect(() => Game.restore(saved)).toThrow()
  })
})

describe('PGN', () => {
  it('survives a round trip, including promotion and a custom start', () => {
    const g = play(game('1n5k/P7/8/8/8/8/7P/K7 w - - 0 1', TC), 'a7b8n h8g7', 0)
    g.resign('b', 1)
    const pgn = exportPgn(g.state)
    expect(pgn).toContain('[Result "1-0"]')
    expect(pgn).toContain('[%clk 0:01:00]')
    const back = importPgn(pgn)
    expect(back.startFen).toBe(g.state.config.startFen)
    expect(back.moves.map((m) => m.san)).toEqual(['axb8=N', 'Kg7'])
  })
  it('copes with quotes and slashes in names', () => {
    const g = play(game(), 'e2e4')
    g.state.config.players.w.name = 'Bob "The \\ Rook" Lee'
    expect(importPgn(exportPgn(g.state)).moves).toHaveLength(1)
  })
  it('reads comments, variations and annotations', () => {
    const p = importPgn('1. e4! {best by test} e5 (1... c5 2. Nf3) 2. Nf3 $1 Nc6 3. Bb5 a6?! 1/2-1/2')
    expect(p.moves.map((m) => m.san)).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6'])
    expect(p.result).toBe('1/2-1/2')
  })
  it('splits files with several games', () => {
    const one = '[White "A"]\n[Black "B"]\n\n1. e4 {[White "not a tag"]\n[x "y"]} e5 *'
    expect(splitPgn(`${one}\r\n\r\n${one}\n\n${one}`)).toHaveLength(3)
  })
  it('explains what is wrong', () => {
    expect(() => importPgn('1. e4 e5 2. Ke3')).toThrow('Ke3')
    expect(() => importPgn('hello there')).toThrow()
    expect(() => importPgn('')).toThrow()
    expect(() => importPgn('[Variant "Atomic"]\n\n1. e4 *')).toThrow('Atomic')
  })
  it('tells FEN from PGN', () => {
    expect(looksLikeFen(DEFAULT_POSITION)).toBe(true)
    expect(looksLikeFen('1. e4 e5')).toBe(false)
  })
})

describe('premoves', () => {
  const start = boardMap(DEFAULT_POSITION)
  const none = { k: false, q: false }
  it('ignores blockers but follows how pieces move', () => {
    expect(premoveDests(start, 'b1', none).sort()).toEqual(['a3', 'c3', 'd2'])
    expect(premoveDests(start, 'a1', none)).toHaveLength(14)
    expect(premoveDests(start, 'e2', none).sort()).toEqual(['d3', 'e3', 'e4', 'f3'])
    expect(premoveDests(start, 'e7', none)).toContain('e5')
  })
  it('offers castling only while it is still allowed', () => {
    expect(premoveDests(start, 'e1', { k: true, q: true })).toEqual(expect.arrayContaining(['g1', 'c1']))
    expect(castlingAfter(DEFAULT_POSITION, 'w', [{ from: 'h1', to: 'h3' }])).toEqual({ k: false, q: true })
  })
  it('shows the board after a queue, moving the rook when castling', () => {
    const b = applyPremoves(boardMap('4k3/8/8/8/8/8/P7/4K2R w K - 0 1'), [
      { from: 'e1', to: 'g1' },
      { from: 'a2', to: 'a4' },
      { from: 'a4', to: 'a5' },
    ])
    expect(Object.keys(b).sort()).toEqual(['a5', 'e8', 'f1', 'g1'])
  })
})

describe('material', () => {
  it('lists captures and the balance, counting promotions', () => {
    const g = play(game(), 'e2e4 d7d5 e4d5 d8d5')
    expect(capturedBy(g.state.plies, 'w')).toEqual(['p'])
    expect(materialBalance(boardMap(g.fen))).toBe(0)
    expect(materialBalance(boardMap('7k/8/8/8/8/8/8/KQ6 w - - 0 1'))).toBe(9)
  })
})
