import { describe, expect, it, vi } from 'vitest'
import { NEW_RATING, rate } from '../src/core/glicko'
import { importPgn } from '../src/core/pgn'
import type { Bot } from '../src/bots/types'
import type { Engine } from '../src/engine/engine'
import { answer, begin, puzzlePgn, reply, sideOf, wanted, type Puzzle } from '../src/puzzles/attempt'
import { dailyStreak, dayKey, dueNow, EMPTY, readProgress, record, recordDaily, remember, reviewed, STEPS } from '../src/puzzles/progress'
import { botSolves, botTime, ladder, LIVES, PENALTY, Racer } from '../src/puzzles/race'
import { PuzzleSource, type Files, type PuzzleIndex } from '../src/puzzles/source'

/** Not a real tactic, just two moves each to go through the motions. */
const two: Puzzle = {
  id: 'two', fen: '3r2k1/5ppp/8/8/8/8/3R1PPP/3R2K1 b - - 0 1', moves: ['h7h6', 'd2d8', 'g8h7', 'd8h8'], rating: 1200, themes: ['fork'],
}
const mate: Puzzle = { id: 'mate', fen: '6k1/1p3ppp/8/8/8/8/5PPP/R2R2K1 b - - 0 1', moves: ['b7b6', 'a1a8'], rating: 700, themes: ['mateIn1', 'backRankMate'] }

describe('Glicko-2', () => {
  it("matches the worked example in Glickman's paper", () => {
    const r = rate({ rating: 1500, rd: 200, vol: 0.06 }, [
      { rating: 1400, rd: 30, score: 1 }, { rating: 1550, rd: 100, score: 0 }, { rating: 1700, rd: 300, score: 0 },
    ])
    expect(r.rating).toBeCloseTo(1464.06, 1)
    expect(r.rd).toBeCloseTo(151.52, 1)
    expect(r.vol).toBeCloseTo(0.05999, 4)
  })
  it('gets less sure without results', () => {
    expect(rate({ rating: 1500, rd: 200, vol: 0.06 }, []).rd).toBeCloseTo(200.27, 1)
    expect(rate({ rating: 1500, rd: 350, vol: 0.06 }, []).rd).toBe(350)
  })
  it('survives extreme upsets', () => {
    const r = rate({ rating: 200, rd: 60, vol: 0.06 }, [{ rating: 3000, rd: 80, score: 1 }])
    expect(r.rating).toBeGreaterThan(200)
    expect(Number.isFinite(r.vol)).toBe(true)
  })
})

describe('solving a puzzle', () => {
  it('starts with the opponent, then alternates', () => {
    let a = begin(two)
    expect(sideOf(two)).toBe('w')
    expect(wanted(a)).toBeNull()
    expect(answer(a, 'd2d8')).toBeNull()
    a = reply(a)
    expect(wanted(a)).toBe('d2d8')
    a = answer(a, 'd2d8')!
    expect(a.solved).toBe(false)
    a = reply(a)
    a = answer(a, 'd8h8')!
    expect(a.solved).toBe(true)
    expect(reply(a)).toBe(a)
  })
  it('refuses other moves', () => {
    expect(answer(reply(begin(two)), 'd2d7')).toBeNull()
  })
  it('accepts any checkmate, not only the listed one', () => {
    const a = answer(reply(begin(mate)), 'd1d8')!
    expect(a.solved).toBe(true)
    expect(a.lastMove).toEqual({ from: 'd1', to: 'd8' })
  })
  it('can be opened as a game', () => {
    const g = importPgn(puzzlePgn(mate))
    expect(g.startFen).toBe(mate.fen)
    expect(g.moves.map((m) => m.san)).toEqual(['b6', 'Ra8#'])
  })
})

describe('progress', () => {
  const noon = new Date(2026, 2, 10, 12).getTime()
  const DAY = 86_400_000
  it('moves the rating only for rated puzzles, and quickly at first', () => {
    const up = record(EMPTY, two, true, true)
    expect(up.rating.rating).toBeGreaterThan(NEW_RATING.rating + 100)
    expect(up).toMatchObject({ solved: 1, streak: 1, bestStreak: 1, seen: ['two'], themes: { fork: [1, 1] } })
    expect(record(EMPTY, two, false, false).rating).toEqual(NEW_RATING)
  })
  it('finds the level of a player from a handful of results', () => {
    // Someone of strength 1700, fed puzzles near their current rating.
    let p = EMPTY
    let seed = 5
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 80; i++) {
      const rating = p.rating.rating - 60 + (rng() - 0.5) * 160
      p = record(p, { ...two, id: `p${i}`, rating }, rng() < 1 / (1 + 10 ** ((rating - 1700) / 400)), true)
    }
    expect(p.rating.rating).toBeGreaterThan(1550)
    expect(p.rating.rating).toBeLessThan(1850)
    expect(p.rating.rd).toBeLessThan(110)
  })
  it('breaks a run on a miss but remembers the best one', () => {
    let p = record(record(EMPTY, two, true, false), mate, true, false)
    p = record(p, { ...two, id: 'x' }, false, false)
    expect(p).toMatchObject({ streak: 0, bestStreak: 2, missed: 1 })
  })
  it('brings missed puzzles back after 1, 3, 7, 16 and 35 days', () => {
    let p = remember(EMPTY, two, noon)
    expect(dueNow(p, noon)).toEqual([])
    let day = noon
    for (const [i, wait] of STEPS.entries()) {
      // Any time on the right day will do, but not the evening before.
      expect(dueNow(p, new Date(day + (wait - 1) * DAY).setHours(23, 0)), `step ${i}`).toEqual([])
      day = new Date(day + wait * DAY).setHours(12)
      expect(dueNow(p, new Date(day).setHours(0, 30)), `step ${i}`).toHaveLength(1)
      p = reviewed(p, 'two', true, day)
    }
    expect(p.again).toEqual([])
    expect(p.learnt).toBe(1)
  })
  it('starts over after another miss, and early practice does not skip ahead', () => {
    let p = remember(EMPTY, two, noon)
    p = reviewed(p, 'two', true, noon + 1000)
    expect(p.again[0].step).toBe(0)
    p = reviewed(p, 'two', true, noon + DAY)
    expect(p.again[0].step).toBe(1)
    p = reviewed(p, 'two', false, noon + 2 * DAY)
    expect(p.again).toHaveLength(1)
    expect(p.again[0].step).toBe(0)
  })
  it('counts days in a row with the daily puzzle, and only the first try', () => {
    let p = EMPTY
    for (const d of [3, 2, 1]) p = recordDaily(p, dayKey(noon - d * DAY), true)
    expect(dailyStreak(p, noon)).toBe(3)
    p = recordDaily(p, dayKey(noon), false)
    expect(recordDaily(p, dayKey(noon), true)).toBe(p)
    expect(dailyStreak(p, noon)).toBe(4)
    expect(dailyStreak(p, noon + 2 * DAY)).toBe(0)
  })
  it('keeps counting very long daily streaks', () => {
    let p = EMPTY
    for (let d = 200; d >= 0; d--) p = recordDaily(p, dayKey(noon - d * DAY), true)
    expect(dailyStreak(p, noon)).toBe(201)
  })
  it('repairs damaged data', () => {
    expect(readProgress(null)).toEqual(EMPTY)
    expect(readProgress({ rating: 'x', again: [{ puzzle: {} }, 5, null], best: { survival: 'a', 'rush-3': 7 }, seen: [1, 'a'], history: ['b', 3] })).toEqual({
      ...EMPTY, best: { ...EMPTY.best, 'rush-3': 7 }, seen: ['a'], history: [3],
    })
    const p = remember(record(EMPTY, two, false, true), two, noon)
    expect(readProgress(JSON.parse(JSON.stringify(p)))).toEqual(p)
  })
})

describe('choosing puzzles', () => {
  const index: PuzzleIndex = {
    version: '1', total: 6, themes: ['fork', 'pin'],
    chunks: [
      { file: 'a', from: 1200, count: 2, themes: [2, 0] }, { file: 'b', from: 1300, count: 2, themes: [1, 1] }, { file: 'c', from: 2500, count: 1, themes: [0, 1] },
    ],
  }
  const row = (id: string, rating: number, t: string) => `${id}|${two.fen.split(' ').slice(0, 4).join(' ')}|${two.moves.join(' ')}|${rating}|${t}`
  const data: Record<string, string> = {
    a: [row('a1', 1210, '0'), row('a2', 1290, '0')].join('\n'), b: [row('b1', 1305, '0'), row('b2', 1390, '1')].join('\n'), c: row('c1', 2550, '1'),
  }
  const source = (broken: string[] = []) => {
    const files: Files = {
      index: async () => index,
      read: vi.fn(async (f: string) => {
        if (broken.includes(f)) throw new Error('offline')
        return data[f]
      }),
      keep: async () => true,
    }
    return { files, src: new PuzzleSource(() => files, () => 0) }
  }
  it('takes one close to the wanted rating', async () => {
    const { src, files } = source()
    expect(await src.pick({ rating: 1215 })).toEqual({ ...two, id: 'a1', rating: 1210 })
    expect((await src.pick({ rating: 1385 }))!.id).toBe('b2')
    // Far-away files are not even fetched.
    expect(files.read).not.toHaveBeenCalledWith('c')
  })
  it('keeps to the theme and skips seen puzzles', async () => {
    const { src } = source()
    expect((await src.pick({ rating: 1200, theme: 'pin' }))!.id).toBe('b2')
    expect((await src.pick({ rating: 1200, theme: 'pin', avoid: new Set(['b2']) }))!.id).toBe('c1')
    expect(await src.pick({ rating: 1200, theme: 'pin', avoid: new Set(['b2', 'c1']) })).toBeNull()
    expect(await src.pick({ rating: 1200, theme: 'nonsense' })).toBeNull()
  })
  it('makes do with what is on the device when offline', async () => {
    expect((await source(['a']).src.pick({ rating: 1215 }))!.id).toBe('b1')
    await expect(source(['a', 'b', 'c']).src.pick({ rating: 1215 })).rejects.toThrow('offline')
  })
  it('gives everyone the same puzzle on the same day, and different ones over time', async () => {
    const one = source().src
    const other = new PuzzleSource(() => source().files, () => 0.9)
    const ids = new Set<string>()
    for (let d = 1; d <= 28; d++) {
      const day = `2026-02-${String(d).padStart(2, '0')}`
      const p = await one.daily(day)
      expect(await other.daily(day)).toEqual(p)
      ids.add(p.id)
    }
    expect(ids.size).toBe(4)
  })
})

describe('races', () => {
  it('take ten seconds off for a miss, and stop at zero', () => {
    const r = new Racer(180_000, null, 0)
    r.book(two, true, 5000)
    r.book(two, false, 9000)
    expect(r.score).toBe(1)
    expect(r.left(9000)).toBe(180_000 - 9000 - PENALTY)
    expect(r.over(169_999)).toBe(false)
    expect(r.over(170_000)).toBe(true)
    r.book(two, true, 171_000)
    expect(r.score).toBe(1)
  })
  it('survival ends with the third miss and never by time', () => {
    const r = new Racer(null, LIVES, 0)
    expect(r.over(1e12)).toBe(false)
    for (let i = 0; i < 3; i++) r.book(two, false, i)
    expect(r.over(4)).toBe(true)
    expect(r.livesLeft()).toBe(0)
  })
  it('get harder with every puzzle, up to a limit', () => {
    expect(ladder(0)).toBeLessThan(600)
    expect(ladder(20)).toBeGreaterThan(ladder(19))
    expect(ladder(500)).toBe(2900)
  })
  it('bots need longer for puzzles above their level', () => {
    expect(botTime(1000, { ...two, rating: 2000 }, () => 0.5)).toBeGreaterThan(botTime(2000, { ...two, rating: 1000 }, () => 0.5))
  })
  it('bots only score when they find every move themselves', async () => {
    const bot = { elo: 3200, style: 'balanced', openings: ['italian'] } as unknown as Bot
    const plays = (...moves: string[]) =>
      ({ search: async () => ({ move: moves.shift(), score: 0, candidates: [], lines: [] }) }) as unknown as Engine
    expect(await botSolves(plays('d2d8', 'd8h8'), bot, two)).toBe(true)
    expect(await botSolves(plays('d2d8', 'd8d7'), bot, two)).toBe(false)
    expect(await botSolves(plays('d1d8'), bot, mate)).toBe(true)
  })
})
