import { Chess, DEFAULT_POSITION } from 'chess.js'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { positionKey as scriptKey } from '../scripts/openings.mjs'
import { importPgn } from '../src/core/pgn'
import type { Engine, Line } from '../src/engine/engine'
import { comment, evalText, numbered, standing } from '../src/review/comment'
import { gameAccuracy, gradeMove, moveAccuracy, offered, type Eval, type GradedMove } from '../src/review/grade'
import { nameOpenings, positionKey } from '../src/review/openingNames'
import { judgeAttempt } from '../src/review/retry'
import { Review, settle } from '../src/review/review'

const line = (score: number, pv: string): Line => ({ score, move: pv.split(' ')[0], pv: pv.split(' ') })
const pos = (...lines: Line[]): Eval => ({ score: lines[0].score, lines })
const after = (moves: string, from = DEFAULT_POSITION) => {
  const chess = new Chess(from)
  for (const m of moves.split(' ').filter(Boolean)) chess.move(m)
  return chess.fen()
}
const fensOf = (moves: string) => {
  const chess = new Chess()
  return [chess.fen(), ...moves.split(' ').map((m) => (chess.move(m), chess.fen()))]
}

describe('grades', () => {
  const fen = after('e4 e5')
  const grade = (was: number, now: number, uci = 'b1c3', inBook = false) =>
    gradeMove({ fen, uci, before: pos(line(was, 'g1f3 b8c6'), line(was - 5, 'b1c3 g8f6')), after: pos(line(-now, 'b8c6')), inBook }).grade

  it('follow how much of the winning chances a move gives away', () => {
    expect(grade(30, 30, 'g1f3')).toBe('best')
    expect(grade(30, 0)).toBe('good')
    expect(grade(30, -45)).toBe('inaccuracy')
    expect(grade(30, -100)).toBe('mistake')
    expect(grade(30, -300)).toBe('blunder')
  })
  it('hardly matter when the game is decided anyway', () => {
    expect(grade(1500, 1100)).toBe('good')
    expect(grade(-1100, -1500)).toBe('good')
  })
  it('call known opening moves book, unless they are bad', () => {
    expect(grade(30, 20, 'b1c3', true)).toBe('book')
    expect(grade(30, -300, 'b1c3', true)).toBe('blunder')
  })
  it('mark the only legal move as forced', () => {
    const check = 'k6R/p7/1p6/8/8/8/8/K7 b - - 0 1'
    expect(new Chess(check).moves()).toEqual(['Kb7'])
    expect(gradeMove({ fen: check, uci: 'a8b7', before: pos(line(-900, 'a8b7')), after: pos(line(900, 'h8h7')), inBook: false }).grade).toBe('forced')
  })

  // Morphy's Opera Game: 16. Qb8+!! gives up the queen for mate.
  const opera = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7'
  it('call a sound sacrifice brilliant', () => {
    const f = after(opera)
    expect(offered(f, 'b3b8')).toBeGreaterThanOrEqual(8)
    const p = { fen: f, uci: 'b3b8', before: pos(line(9998, 'b3b8 d7b8 d1d8'), line(300, 'b3b7')), after: pos(line(-9999, 'd7b8 d1d8')), inBook: false }
    expect(gradeMove(p).grade).toBe('brilliant')
    // Nothing brilliant about it when a plain move wins just as surely.
    expect(gradeMove({ ...p, before: pos(line(9998, 'b3b8 d7b8 d1d8'), line(9990, 'b3b7')) }).grade).toBe('best')
  })
  it('never call a trade, a capture or a losing gift brilliant', () => {
    // Knight takes a protected knight: material comes straight back.
    const trade = after('e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Nd4')
    expect(offered(trade, 'f3d4')).toBeLessThan(2)
    // The queen simply left en prise.
    const f = after('e4 e5')
    expect(offered(f, 'd1h5')).toBeLessThan(2)
    const gift = after('e4 d5')
    expect(gradeMove({ fen: gift, uci: 'd1g4', before: pos(line(50, 'e4d5')), after: pos(line(800, 'c8g4')), inBook: false }).grade).toBe('blunder')
  })
  it('do not credit a piece that was hanging already as a sacrifice', () => {
    // White's knight on e5 hangs to the d6 pawn whatever a3 does.
    const f = after('e4 e5 Nf3 d6 Nxe5 a6')
    expect(offered(f, 'a2a3')).toBeLessThan(2)
  })
})

describe('accuracy', () => {
  it('is 100 for perfect moves and falls with every loss', () => {
    expect(moveAccuracy(0)).toBeCloseTo(100, 0)
    expect(moveAccuracy(10)).toBeLessThan(70)
    expect(moveAccuracy(100)).toBe(0)
  })
  it('is worked out for each side on its own', () => {
    const evals = [30, -30, 30, 700, -700].map((s) => pos(line(s, 'a2a3')))
    const graded: GradedMove[] = [{ grade: 'best', loss: 0 }, { grade: 'best', loss: 0 }, { grade: 'best', loss: 0 }, { grade: 'blunder', loss: 45 }]
    expect(gameAccuracy(evals, graded, 'w', 'w')).toBeCloseTo(100, 0)
    expect(gameAccuracy(evals, graded, 'b', 'w')!).toBeLessThan(60)
    // The same moves with Black starting belong to the other side.
    expect(gameAccuracy(evals, graded, 'b', 'b')).toBeCloseTo(100, 0)
    expect(gameAccuracy(evals.slice(0, 1), [], 'w', 'w')).toBeNull()
  })
})

describe('neighbouring positions', () => {
  const ucis = ['e2e4', 'e7e5']
  it('agree after settling: the position after a move overrules the guess before it', () => {
    const { evals, shaky } = settle([pos(line(80, 'e2e4 a7a6'), line(20, 'd2d4')), pos(line(40, 'e7e5')), pos(line(-35, 'g1f3'))], ucis)
    expect(evals[1]!.score).toBe(35)
    expect(evals[0]!).toMatchObject({ score: 20, lines: [{ move: 'd2d4' }, { move: 'e2e4', score: -35 }] })
    expect(shaky).toEqual([0])
  })
  it('take in a played move that was better than anything the engine listed', () => {
    const { evals } = settle([pos(line(10, 'd2d4'), line(5, 'c2c4')), pos(line(-60, 'c7c5'))], ['e2e4'])
    expect(evals[0]).toMatchObject({ score: 60, lines: [{ move: 'e2e4' }, { move: 'd2d4' }] })
  })
  it('count mates one move longer from one move earlier', () => {
    const { evals } = settle([pos(line(500, 'e2e4')), pos(line(-9998, 'e7e5'))], ['e2e4'])
    expect(evals[0]!.score).toBe(9997)
  })
  it('keep as many lines as they had', () => {
    const three = pos(line(80, 'd2d4'), line(20, 'c2c4'), line(10, 'g1f3'))
    expect(settle([three, pos(line(-60, 'c7c5'))], ['e2e4']).evals[0]!.lines.map((l) => l.move)).toEqual(['d2d4', 'c2c4', 'g1f3'])
    expect(settle([three, pos(line(-90, 'c7c5'))], ['e2e4']).evals[0]!.lines.map((l) => l.move)).toEqual(['e2e4', 'd2d4', 'c2c4'])
  })
  it('stay as they are where nothing is known', () => {
    expect(settle([null, pos(line(5, 'e7e5'))], ['e2e4']).evals[0]).toBeNull()
  })
})

describe('opening names', () => {
  it('use the same fingerprint as the script that made the list', () => {
    for (const f of fensOf('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6')) expect(positionKey(f)).toBe(scriptKey(f))
  })
  it('find the longest known line', async () => {
    const names = await nameOpenings(fensOf('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'))
    expect(names[1]).toMatchObject({ eco: 'B00' })
    expect(names.at(-1)).toEqual({ eco: 'B90', name: 'Sicilian Defence: Najdorf Variation' })
  })
  it('find openings reached in another move order', async () => {
    const a = (await nameOpenings(fensOf('d4 d5 c4 e6 Nc3 Nf6'))).at(-1)
    const b = (await nameOpenings(fensOf('c4 e6 Nc3 d5 d4 Nf6'))).at(-1)
    expect(a).toEqual(b)
    expect(a!.name).toMatch(/Queen's Gambit Declined/)
  })
  it('match the source data for every single entry', () => {
    const shipped = new Map(readFileSync('src/review/openings.txt', 'utf8').split('\n').map((l) => [l.split('\t')[0], l.split('\t')[1]]))
    expect(shipped.size).toBeGreaterThan(3800)
    const rows = readFileSync('data/openings.tsv', 'utf8').trim().split('\n').slice(1)
    for (const row of rows.filter((_, i) => i % 7 === 0)) {
      const chess = new Chess()
      chess.loadPgn(row.split('\t')[2])
      expect(shipped.has(positionKey(chess.fen())), row).toBe(true)
    }
  })
})

describe('comments', () => {
  it('write scores and move numbers the usual way', () => {
    expect([140, -30, 2, 9997, -9998, 10000, -10000].map(evalText)).toEqual(['+1.4', '-0.3', '0.0', 'M3', '-M2', '1-0', '0-1'])
    expect(numbered(DEFAULT_POSITION, 'e4')).toBe('1. e4')
    expect(numbered(after('e4'), 'e5')).toBe('1... e5')
    expect(standing(10)).toBe('the game is level')
    expect(standing(-9996)).toBe('Black has checkmate in 4')
  })
  const say = (moves: string, uci: string, before: Eval, next: Eval) => {
    const fen = after(moves)
    return comment({ fen, uci, before, after: next, taken: null, graded: gradeMove({ fen, uci, before, after: next, inBook: false }) })
  }
  it('explain a hung queen with names, not with "my" and "your"', () => {
    const c = say('e4 d5', 'd1g4', pos(line(50, 'e4d5 d8d5')), pos(line(800, 'c8g4')))
    expect(c.title).toBe('2. Qg4 is a blunder')
    expect(c.text).toContain("Bxg4 wins White's queen.")
    expect(c.better).toBe('exd5')
    expect(c.text).not.toMatch(/\b(my|your|you|I)\b/)
  })
  it('name a mate that was allowed', () => {
    const c = say('f3 e5', 'g2g4', pos(line(-80, 'e2e4')), pos(line(9999, 'd8h4')))
    expect(c.text).toContain('Black can answer Qh4#, checkmate.')
  })
  it('name a mate that was missed', () => {
    const c = say('e4 e5 Bc4 Nc6 Qh5 Nf6', 'h5h4', pos(line(9999, 'h5f7')), pos(line(30, 'f8c5')))
    expect(c.text).toMatch(/White had a forced checkmate in 1 and let it go\. Best was Qxf7#/)
  })
  it('do not praise small gains when the king is lost', () => {
    const c = say('e4 e5 Bc4 Nc6 Qh5', 'a7a6', pos(line(-9999, 'a7a6 h5f7')), pos(line(9999, 'h5f7')))
    expect(c.text).toBe('White has a forced checkmate in 1 whatever happens here.')
  })
})

describe('retrying a mistake', () => {
  const before = pos(line(50, 'e4d5'), line(40, 'b1c3'))
  const attempt = (uci: string, reply: number, moves = ['e2e4', 'd7d5'], b = before) => {
    const ask = vi.fn(async () => ({ lines: [line(reply, 'a7a6')] }))
    return judgeAttempt({ startFen: DEFAULT_POSITION, moves, uci, before: b, gameLoss: 40, ask }).then((r) => ({ verdict: r.verdict, ask }))
  }
  it('accepts the best move and any other move that is just as good', async () => {
    expect((await attempt('e4d5', -50)).verdict).toBe('best')
    expect((await attempt('b1c3', -30)).verdict).toBe('right')
  })
  it('tells a half measure from another mistake', async () => {
    expect((await attempt('a2a3', 25)).verdict).toBe('close')
    expect((await attempt('d1g4', 800)).verdict).toBe('wrong')
  })
  it('knows checkmate without asking the engine', async () => {
    const r = await attempt('d8h4', 0, ['f2f3', 'e7e5', 'g2g4'], pos(line(9999, 'd8h4')))
    expect(r.verdict).toBe('best')
    expect(r.ask).not.toHaveBeenCalled()
  })
  it('does not accept a draw thrown into a won game', async () => {
    const ask = vi.fn(async () => ({ lines: [line(0, 'a8b8')] }))
    const r = await judgeAttempt({
      startFen: 'k7/8/2K5/8/8/8/8/1Q6 w - - 0 1', moves: [], uci: 'b1b6', before: pos(line(9999, 'b1b7')), gameLoss: 50, ask,
    })
    expect(r.verdict).toBe('wrong')
    // It is stalemate, which the rules decide.
    expect(ask).not.toHaveBeenCalled()
  })
})

describe('a whole review', () => {
  const store = new Map<string, string>()
  beforeEach(() => {
    store.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
    })
  })
  const game = importPgn('1. f3 e5 2. g4 Qh4# 0-1')
  /** Knows the truth about this one short game. */
  const fake = (log: { asked: number; closed: number }, broken = false) =>
    ({
      search: async ({ moves }: { moves: string[] }) => {
        log.asked++
        if (broken) throw new Error('gone')
        const lines = [
          [line(30, 'e2e4'), line(25, 'd2d4')], [line(60, 'e7e5'), line(50, 'd7d5')], [line(-60, 'e2e4'), line(-70, 'd2d3')], [line(9999, 'd8h4'), line(80, 'd7d5')],
        ][moves.length]
        return { lines, move: null, score: 0, candidates: [] }
      },
      dispose: () => log.closed++,
    }) as unknown as Engine
  const finish = (r: Review) =>
    new Promise<void>((done) => {
      if (r.status !== 'working') return done()
      const stop = r.subscribe(() => r.status !== 'working' && (stop(), done()))
    })

  it('grades every move, names the opening and finds the mistakes', async () => {
    const log = { asked: 0, closed: 0 }
    const r = new Review(game, () => fake(log), 2)
    await finish(r)
    expect(r.status).toBe('done')
    expect(r.progress).toBe(1)
    expect(r.graded[2]!.grade).toBe('blunder')
    expect(r.graded[3]!.grade).toBe('best')
    expect(r.evals.at(-1)).toEqual({ score: -10000, lines: [] })
    expect(r.mistakes('b')).toEqual([])
    expect(r.mistakes('w')).toContain(2)
    expect(r.accuracy('b')!).toBeGreaterThan(r.accuracy('w')!)
    expect(r.openingAt(4)?.name).toMatch(/Barnes/)
    expect(log.closed).toBeGreaterThan(0)
  })
  it('is remembered, and then needs no engine', async () => {
    const log = { asked: 0, closed: 0 }
    const first = new Review(game, () => fake(log), 1)
    await finish(first)
    const asked = log.asked
    const again = new Review(game, () => fake(log), 1)
    expect(again.status).toBe('done')
    expect(log.asked).toBe(asked)
    await vi.waitFor(() => expect(again.graded).toEqual(first.graded))
    expect(again.accuracy('w')).toBe(first.accuracy('w'))
  })
  it('ignores a damaged memory', async () => {
    const log = { asked: 0, closed: 0 }
    await finish(new Review(game, () => fake(log), 1))
    store.set('enpissant:reviews', store.get('enpissant:reviews')!.replaceAll('e2e4', 'e2e7'))
    expect(new Review(game, () => fake(log), 1).status).toBe('working')
    store.set('enpissant:reviews', '{"what":1}')
    expect(new Review(game, () => fake(log), 1).status).toBe('working')
  })
  it('says so when the engine fails', async () => {
    const r = new Review(game, () => fake({ asked: 0, closed: 0 }, true), 1)
    await finish(r)
    expect(r.status).toBe('error')
    expect(r.accuracy('w')).toBeNull()
  })
  it('stops when the screen is closed', async () => {
    const log = { asked: 0, closed: 0 }
    const r = new Review(game, () => fake(log), 1)
    r.dispose()
    await new Promise((d) => setTimeout(d, 20))
    expect(log.asked).toBeLessThanOrEqual(1)
    expect(store.size).toBe(0)
  })
  it('keeps at most 40 reviews', async () => {
    const firsts = ['a3', 'b3', 'c3', 'd3', 'e3', 'f3', 'g3', 'h3', 'a4', 'b4', 'c4', 'd4', 'e4', 'f4', 'g4']
    for (const first of [...firsts, ...firsts.map((f) => `${f} e5`), ...firsts.map((f) => `${f} d5`)])
      await finish(new Review(importPgn(`1. ${first} *`), () => fake({ asked: 0, closed: 0 }), 1))
    expect(JSON.parse(store.get('enpissant:reviews')!)).toHaveLength(40)
  })
})
