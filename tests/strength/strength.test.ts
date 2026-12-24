import { describe, expect, it } from 'vitest'
import { OPENINGS } from '../../src/bots/openings'
import { bot, engine, match } from './match'

/**
 * Stronger, weaker, games, milliseconds per move. Strong bots need time to show their strength: far
 * below what the app gives them, 1700 and 2200 see equally little and play alike.
 */
const LADDER = [
  [600, 200, 20, 40],
  [1000, 600, 20, 40],
  [1320, 1000, 20, 40],
  [1700, 1320, 12, 60],
  [2200, 1700, 8, 150],
  [2700, 2200, 8, 150],
  [3200, 2700, 8, 150],
]

describe('a higher rating beats a lower one', () => {
  it.each(LADDER)('%i beats %i', async (hi, lo, games, searchMs) => {
    const r = await match(bot(hi), bot(lo), games, { engines: 4, searchMs, seed: hi })
    expect(r.rate, `${hi} took ${r.points} of ${games}`).toBeGreaterThanOrEqual(0.6)
  }, 200_000)

  it('1300, from our own model, is level with 1320, from Stockfish', async () => {
    const r = await match(bot(1320), bot(1300), 40, { engines: 4, seed: 5 })
    // Forty games leave about 8 points of luck either way, so allow three times that around even.
    expect(r.rate).toBeGreaterThan(0.28)
    expect(r.rate).toBeLessThan(0.78)
  }, 200_000)

  it.each(['aggressive', 'defensive', 'trappy', 'grinder'] as const)('style does not upset the rating: %s 1000 beats 500', async (style) => {
    const r = await match(bot(1000, style), bot(500), 8, { engines: 4, seed: 7 })
    expect(r.rate).toBeGreaterThanOrEqual(0.65)
  }, 200_000)
})

describe('favourite openings', () => {
  it('never leave the bot badly off', async () => {
    const e = engine()
    const bad: string[] = []
    const { Chess } = await import('chess.js')
    for (const o of OPENINGS)
      for (const line of o.lines) {
        const chess = new Chess()
        for (const san of line.split(' ')) chess.move(san)
        const { score } = await e.search({ startFen: chess.fen(), moves: [], limit: { depth: 12 } })
        const mine = chess.turn() === o.side ? score : -score
        if (mine < -140) bad.push(`${o.name}: ${mine} after ${line}`)
      }
    e.dispose()
    expect(bad).toEqual([])
  }, 120_000)
})
