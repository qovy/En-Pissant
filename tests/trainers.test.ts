import { Chess } from 'chess.js'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkFen } from '../src/core/rules'
import { nextSquare } from '../src/learn/coordinates'
import { COURSES, findCourse, LINES } from '../src/learn/courses'
import { DRILLS, findDrill, HOLD } from '../src/learn/drills'
import { readStatistics } from '../src/learn/explorer'
import { LESSONS } from '../src/learn/lessons'
import { judge, put, start, takeBack, yourTurn } from '../src/learn/practice'
import { bookLine, dueLines, EMPTY, mark, readLearnt, removeOwn } from '../src/learn/progress'
import { STEPS } from '../src/puzzles/progress'
import { THEMES } from '../src/puzzles/themes'

const START = new Chess().fen()

it('every lesson points to practice that exists', () => {
  for (const l of LESSONS) {
    if (!l.more) continue
    if ('puzzles' in l.more) expect(THEMES[l.more.puzzles], l.id).toBeTruthy()
    if ('endgame' in l.more) expect(findDrill(l.more.endgame), l.id).toBeTruthy()
    if ('opening' in l.more) expect(findCourse(l.more.opening), l.id).toBeTruthy()
  }
})

describe('opening courses', () => {
  it('are legal, in proper notation, and end with your own move', () => {
    expect(new Set(LINES.map((l) => l.id)).size).toBe(LINES.length)
    for (const line of LINES) {
      const chess = new Chess()
      for (const { san } of line.plies) expect(chess.move(san).san, line.id).toBe(san)
      expect(chess.turn(), `${line.id} ends with the other side's move`).not.toBe(line.side)
    }
  })
  it('hardly ever ask for two different moves in the same position', () => {
    // From memory you could not know which one is meant. In these the title tells them apart.
    // The Exchange Spanish, and the two answers to the Italian.
    const known = ['Ba4 or Bxc6', 'Bc5 or Nf6']
    for (const c of COURSES) {
      const answers = new Map<string, Set<string>>()
      for (const l of c.lines) {
        const chess = new Chess()
        for (const { san } of l.plies) {
          const key = chess.fen().split(' ').slice(0, 3).join(' ')
          if (chess.turn() === c.side) answers.set(key, (answers.get(key) ?? new Set()).add(san))
          chess.move(san)
        }
      }
      expect([...answers.values()].filter((s) => s.size > 1).map((s) => [...s].join(' or ')).filter((s) => !known.includes(s)), c.id).toEqual([])
    }
  })
})

describe('the opening explorer', () => {
  const stats = readStatistics(readFileSync('src/learn/explorer.txt', 'utf8'))
  it('knows the first moves and adds up', () => {
    const first = stats.at(START)
    expect(first[0].san).toBe('e4')
    const all = first.reduce((s, m) => s + m.games, 0)
    expect(all).toBeGreaterThan(stats.games * 0.999)
    expect(all).toBeLessThanOrEqual(stats.games)
    for (const m of first) expect(m.won + m.drawn + m.lost).toBe(m.games)
  })
  it('only lists legal moves, most played first', () => {
    const chess = new Chess()
    for (let i = 0; i < 24; i++) {
      const moves = stats.at(chess.fen())
      if (!moves.length) break
      const legal = chess.moves()
      expect(moves.filter((m) => !legal.includes(m.san))).toEqual([])
      expect(moves.map((m) => m.games)).toEqual(moves.map((m) => m.games).sort((a, b) => b - a))
      chess.move(moves[i === 3 && moves[1] ? 1 : 0].san)
    }
    expect(chess.history().length).toBeGreaterThan(8)
  })
  it('counts a position together however it was reached', () => {
    const a = new Chess()
    const b = new Chess()
    for (const m of ['d4', 'Nf6', 'c4', 'e6']) a.move(m)
    for (const m of ['c4', 'e6', 'd4', 'Nf6']) b.move(m)
    expect(stats.at(a.fen()).length).toBeGreaterThan(3)
    expect(stats.at(a.fen())).toEqual(stats.at(b.fen()))
  })
  it('has nothing to say about positions nobody reached', () => expect(stats.at('8/8/8/4k3/8/8/8/K2Q4 w - - 0 1')).toEqual([]))
})

describe('endgame practice', () => {
  const drill = (id: string) => findDrill(id)!
  it('starts from proper positions', () => {
    expect(new Set(DRILLS.map((d) => d.id)).size).toBe(DRILLS.length)
    for (const d of DRILLS) expect(checkFen(d.fen), d.id).toMatchObject({ ok: true })
  })
  it('notices checkmate and stalemate', () => {
    const queen = { ...drill('queen'), fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1' }
    expect(put(start(queen), 'g1g7').over).toMatchObject({ ok: true })
    expect(put(start(queen), 'g1g6').over).toMatchObject({ ok: false, text: expect.stringContaining('Stalemate') })
  })
  it('is happy with a queen only once she has survived the reply', () => {
    const d = { ...drill('lucena'), fen: '8/1P1k4/8/8/8/8/7r/K7 w - - 0 1' }
    const one = put(start(d), 'b7b8q')
    expect(one.over).toBeNull()
    expect(put(one, 'h2h8').over).toMatchObject({ ok: true })
    // This time the king takes her.
    const lost = put(put(start({ ...d, fen: '8/1Pk5/8/8/8/8/7r/K7 w - - 0 1' }), 'b7b8q'), 'c7b8')
    expect(lost.over).toBeNull()
  })
  it('counts a draw as held after enough moves', () => {
    let p = start(drill('philidor'))
    // Moving in a way that never repeats three times.
    const mine = ['a6b6', 'b6c6', 'c6g6', 'g6a6']
    const theirs = ['h7a7', 'a7b7', 'b7c7', 'c7h7']
    for (let i = 0; !p.over; i++) {
      p = put(p, mine[i % 4])
      if (!p.over) p = put(p, theirs[i % 4])
    }
    expect(p.over).toMatchObject({ ok: true })
    expect(p.moves.length).toBeLessThanOrEqual(HOLD * 2)
  })
  it('sees a slip and takes it back', () => {
    const p = put(start(drill('king-pawn')), 'c3d3')
    expect(judge(p, 0).slipped).toBe(true)
    expect(judge(p, -580).slipped).toBe(false)
    const back = takeBack(judge(p, 0))
    expect(back).toMatchObject({ fen: p.drill.fen, slipped: false, helped: true })
    expect(yourTurn(back)).toBe(true)
    const later = takeBack(put(put(start(p.drill), 'c3d4'), 'e6d6'))
    expect(later.fen).toBe(p.drill.fen)
  })
})

describe('progress in learning', () => {
  const day = 86_400_000
  const now = new Date(2026, 5, 10, 15).getTime()
  it('brings lines back later and later', () => {
    let p = bookLine(EMPTY, 'x', true, now)
    expect(dueLines(p, now)).toEqual([])
    expect(dueLines(p, now + day)).toEqual(['x'])
    // Early practice changes nothing.
    expect(bookLine(p, 'x', true, now)).toBe(p)
    p = bookLine(p, 'x', true, now + day)
    expect(p.lines.x.step).toBe(1)
    expect(dueLines(p, now + 2 * day)).toEqual([])
    for (let i = 0; i < 9; i++) p = bookLine(p, 'x', true, p.lines.x.due)
    expect(p.lines.x.step).toBe(STEPS.length - 1)
    p = bookLine(p, 'x', false, now)
    expect(p.lines.x.step).toBe(0)
  })
  it('never takes a perfect mark away', () => {
    expect(mark({ a: 'perfect' }, 'a', 'done').a).toBe('perfect')
    expect(mark({ a: 'done' }, 'a', 'perfect').a).toBe('perfect')
  })
  it('survives damaged data', () => {
    expect(readLearnt(null)).toEqual(EMPTY)
    expect(readLearnt('x')).toEqual(EMPTY)
    const own = { id: 'own-1', title: 'Mine', side: 'w' as const, moves: ['e4'] }
    expect(readLearnt({ lessons: { a: 'done', b: 3 }, coords: { c: 'x', d: 4 }, lines: { l: { step: 1 }, m: { step: 1, due: 5 } }, own: [own, { id: 4 }, null] })).toEqual({
      ...EMPTY, lessons: { a: 'done' }, coords: { d: 4 }, lines: { m: { step: 1, due: 5 } }, own: [own],
    })
  })
  it('forgets a line of your own completely', () => {
    const p = { ...bookLine(EMPTY, 'own-1', true, now), own: [{ id: 'own-1', title: 'Mine', side: 'w' as const, moves: ['e4'] }] }
    expect(removeOwn(p, 'own-1')).toEqual(EMPTY)
  })
})

it('coordinates never repeat a recent square', () => {
  const seen: ReturnType<typeof nextSquare>[] = []
  let r = 0
  for (let i = 0; i < 500; i++) {
    const sq = nextSquare(seen, () => (r = (r * 16807 + 11) % 2147483647) / 2147483647)
    expect(sq).toMatch(/^[a-h][1-8]$/)
    expect(seen.slice(-4)).not.toContain(sq)
    seen.push(sq)
  }
  expect(new Set(seen).size).toBeGreaterThan(60)
})

describe('addresses inside Learn', () => {
  it('never mean two things', () => {
    const tools = [
      ...['coordinates', 'courses', 'drills', 'explorer', 'repeat'],
      ...DRILLS.map((d) => `endgame-${d.id}`),
      ...COURSES.map((c) => `opening-${c.id}`),
      ...LINES.map((l) => `line-${l.id}`),
    ]
    for (const l of LESSONS) expect(tools).not.toContain(l.id)
  })
})
