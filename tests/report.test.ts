import { Chess, DEFAULT_POSITION } from 'chess.js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { boardMap, checkFen } from '../src/core/rules'
import { buildFen, canCastle } from '../src/core/setup'
import type { Color } from '../src/core/types'
import { STEPS } from '../src/puzzles/progress'
import type { SavedGame } from '../src/storage/games'
import type { Digest, Mistake } from '../src/report/digest'

const store = new Map<string, string>()
let room = Infinity
beforeEach(() => {
  store.clear()
  room = Infinity
  vi.resetModules()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (v.length > room) throw new Error('full')
      store.set(k, v)
    },
    removeItem: (k: string) => store.delete(k),
  })
})
const digests = () => import('../src/report/digest')
const stats = () => import('../src/report/stats')
const bringing = () => import('../src/report/bring')
const games = () => import('../src/storage/games')
const backups = () => import('../src/storage/backup')

const DAY = 864e5
const mistake = (more: Partial<Mistake> = {}): Mistake => ({ at: 4, kind: 'other', loss: 20, before: [50, [[50, 'e2e4 e7e5']]], step: 0, due: 0, ...more })
const saved = (id: string, you: Color | undefined, result: string, endedAt = 1): SavedGame => ({ id, pgn: '1. e4 *', white: 'A', black: 'B', result, you, moves: 20, endedAt }) as SavedGame
const about = (more: Partial<Digest> = {}): Digest => ({ eco: 'B20', opening: 'Sicilian Defense: Najdorf Variation', accuracy: 80, theirs: 70, phases: [[800, 10], [700, 10], [0, 0]], mistakes: [], ...more })

describe('what a review is boiled down to', () => {
  it('knows the parts of a game', async () => {
    const { phaseAt } = await digests()
    expect(phaseAt(DEFAULT_POSITION)).toBe(0)
    expect(phaseAt(DEFAULT_POSITION.replace('0 1', '0 10'))).toBe(0)
    expect(phaseAt(DEFAULT_POSITION.replace('0 1', '0 11'))).toBe(1)
    expect(phaseAt('4k3/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 5')).toBe(2)
    expect(phaseAt('r2qk2r/8/8/8/8/8/8/R2QK2R w - - 0 30')).toBe(2)
    expect(phaseAt('r1bqk2r/8/8/8/8/8/8/R2QK2R w - - 0 30')).toBe(1)
  })
  it('sorts mistakes by what happened', async () => {
    const { kindOf } = await digests()
    const at = (score: number, move: string) => ({ score, lines: [{ score, move, pv: [move] }] })
    const free = '4k3/8/8/3q4/8/4N3/8/4K3 w - - 0 1'
    expect(kindOf(free, 'e1e2', at(9990, 'e3d5'), at(-900, 'd5d1'))).toBe('missed-mate')
    expect(kindOf(free, 'e1e2', at(500, 'e3d5'), at(9990, 'd5d1'))).toBe('allowed-mate')
    expect(kindOf(free, 'e1e2', at(500, 'e3d5'), at(500, 'd5d1'))).toBe('missed-win')
    // Puts the queen where a pawn takes it.
    expect(kindOf('4k3/8/2p5/8/8/8/3Q4/4K3 w - - 0 1', 'd2d5', at(800, 'd2d4'), at(100, 'c6d5'))).toBe('gave-away')
    expect(kindOf(DEFAULT_POSITION, 'f2f3', at(30, 'e2e4'), at(80, 'e7e5'))).toBe('other')
  })
  it('brings mistakes back later and later, until they are learnt', async () => {
    const { practised } = await digests()
    const now = new Date(2026, 5, 1, 12).getTime()
    let m = mistake()
    let t = now
    for (let i = 0; i < STEPS.length; i++) {
      m = practised(m, true, t)
      expect(m.learnt).toBeFalsy()
      expect(m.due).toBeGreaterThan(t)
      expect(m.due - t).toBeLessThanOrEqual((STEPS[i] + 1) * DAY)
      // Practising early changes nothing.
      expect(practised(m, true, t)).toEqual(m)
      t = m.due
    }
    expect(practised(m, true, t).learnt).toBe(true)
    const again = practised(m, false, t)
    expect(again).toMatchObject({ step: 0, learnt: false })
    expect(again.due).toBeGreaterThan(t)
  })
  it('survives damaged data', async () => {
    const { readDigests } = await digests()
    for (const bad of [null, 3, 'x', [], { a: null }, { a: {} }, { a: { ...about(), phases: [[1, 2]] } }, { a: { ...about(), accuracy: 'high' } }]) expect(readDigests(bad)).toEqual({})
    const ok = { a: about({ mistakes: [mistake()] }) }
    expect(readDigests(JSON.parse(JSON.stringify(ok)))).toEqual(ok)
    const wrong = [mistake({ kind: 'constructor' as never }), mistake({ before: [1, []] }), mistake({ before: [1, [[1, '<b>']]] }), mistake({ due: NaN }), null]
    expect(readDigests({ a: { ...about(), mistakes: wrong } }).a.mistakes).toEqual([])
  })
})

describe('the report', () => {
  const all = [saved('1', 'w', '1-0', 1), saved('2', 'b', '1-0', 2), saved('3', 'w', '1/2-1/2', 3), saved('4', undefined, '1-0', 4), saved('5', 'w', '0-1', 5)]
  it('counts only your own games', async () => {
    const { report } = await stats()
    const r = report(all, { '1': about({ accuracy: 90 }), '3': about({ opening: 'Sicilian Defense: Dragon', accuracy: 70 }), '4': about() }, null)
    expect(r).toMatchObject({ games: 4, total: { won: 1, drawn: 1, lost: 2 }, accuracy: 80 })
    expect(r.checked.map((c) => c.game.id)).toEqual(['1', '3'])
    expect(r.openings).toEqual([{ name: 'Sicilian Defense', side: 'w', games: 2, won: 1, drawn: 1, lost: 0, accuracy: 80 }])
    expect(r.phases).toEqual([80, 70, null])
  })
  it('can look at one colour, and at the last games only', async () => {
    const { report } = await stats()
    expect(report(all, {}, 'b')).toMatchObject({ games: 1, total: { won: 0, drawn: 0, lost: 1 }, accuracy: null })
    expect(report(all, {}, null, 1).total).toEqual({ won: 0, drawn: 0, lost: 1 })
  })
  it('names the weakest part only when it stands out', async () => {
    const { weakest } = await stats()
    expect(weakest([80, 70, null])).toBe(1)
    expect(weakest([80, 79, 81])).toBe(null)
    expect(weakest([null, null, 40])).toBe(null)
  })
  it('gives the worst mistakes first', async () => {
    const { dueMistakes, ownMistakes } = await stats()
    const list = [mistake({ loss: 10 }), mistake({ loss: 40 }), mistake({ due: 5 }), mistake({ due: 50 }), mistake({ learnt: true })]
    const due = dueMistakes(ownMistakes(all, { '1': about({ mistakes: list }) }), 10)
    expect(due.map((d) => [d.mistake.loss, d.mistake.due])).toEqual([[40, 0], [10, 0], [20, 5]])
  })
})

const PGN = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2024.03.09"]
[White "MeMe"]
[Black "Them"]
[Result "1-0"]
[UTCDate "2024.03.09"]
[UTCTime "18:30:00"]
[Link "https://example.com/1"]
[CurrentPosition "xyz"]

1. e4 {[%clk 0:09:58]} 1... e5 {[%clk 0:09:57]} 2. Qh5 {[%clk 0:09:50]} {Bold} 2... Nc6 3. Bc4 Nf6 4. Qxf7# 1-0`

describe('bringing your games along', () => {
  it('drops clock times and links, and keeps the words', async () => {
    const { slim } = await bringing()
    const s = slim(PGN)
    expect(s).not.toMatch(/clk|Link|CurrentPosition/)
    expect(s).toContain('{Bold}')
    const chess = new Chess()
    chess.loadPgn(s)
    expect(chess.isCheckmate()).toBe(true)
  })
  it('finds you among the players', async () => {
    const { playersIn } = await bringing()
    expect(playersIn([PGN, PGN.replace('"Them"', '"Other"'), PGN.replace('"MeMe"', '"meme"')])[0]).toEqual({ name: 'MeMe', games: 3 })
    expect(playersIn(['1. e4 *'])).toEqual([])
  })
  it('keeps the date, the side and the result', async () => {
    const { toSaved } = await bringing()
    const now = Date.UTC(2026, 0, 1)
    const g = toSaved(PGN, 'MEME', now)!
    expect(g).toMatchObject({ you: 'w', result: '1-0', white: 'MeMe', black: 'Them', moves: 4, endedAt: Date.UTC(2024, 2, 9, 18, 30) })
    expect(toSaved(PGN, 'Them', now)!.id).toBe(g.id)
    expect(toSaved(PGN.replace('18:30', '19:30'), 'MeMe', now)!.id).not.toBe(g.id)
    expect(toSaved(PGN.replaceAll('2024.03.09', '2099.03.09'), 'MeMe', now)!.endedAt).toBe(now)
    expect(toSaved(PGN.replaceAll('2024.03.09', '????.??.??'), 'MeMe', now)!.endedAt).toBe(now)
  })
  it('leaves out what is not yours, not finished or not readable', async () => {
    const { toSaved } = await bringing()
    expect(toSaved(PGN, 'Someone', 1)).toBeNull()
    expect(toSaved(PGN.replaceAll('1-0', '*'), 'MeMe', 1)).toBeNull()
    expect(toSaved('nonsense', 'MeMe', 1)).toBeNull()
  })
  it('adds each game once, however often the file is read', async () => {
    const { bring } = await bringing()
    const file = [PGN, PGN, PGN.replace('18:30', '19:30'), 'rubbish']
    expect(await bring(file, 'MeMe', () => {}, () => false)).toEqual({ added: 2, usable: 3, skipped: 1 })
    expect(await bring(file, 'MeMe', () => {}, () => false)).toEqual({ added: 0, usable: 3, skipped: 1 })
    expect((await games()).getGames()).toHaveLength(2)
    expect(await bring(file, 'MeMe', () => {}, () => true)).toBeNull()
  })
})

describe('the list of games', () => {
  const many = (n: number, from = 0) => Array.from({ length: n }, (_, i) => saved(`g${from + i}`, 'w', '1-0', from + i))
  it('has a limit, and new ones never push out the ones you have', async () => {
    const { addGames, getGames, KEEP } = await games()
    expect(addGames(many(10))).toBe(10)
    expect(addGames(many(KEEP + 50, 100))).toBe(KEEP - 10)
    expect(getGames()).toHaveLength(KEEP)
    expect(getGames().filter((g) => g.endedAt < 10)).toHaveLength(10)
    expect(getGames()[0].endedAt).toBe(100 + KEEP + 49)
    expect(addGames(many(5, 9000))).toBe(0)
  })
  it('takes as many as fit when storage is nearly full', async () => {
    const { addGames, getGames } = await games()
    addGames(many(10))
    room = JSON.stringify(getGames()).length * 4
    const n = addGames(many(100, 100))
    expect(n).toBeGreaterThan(5)
    expect(n).toBeLessThan(40)
    expect(getGames()).toHaveLength(10 + n)
    expect(JSON.parse(store.get('enpissant:games')!)).toHaveLength(10 + n)
  })
})

describe('a backup', () => {
  it('brings everything back', async () => {
    const { makeBackup, readBackup, restoreBackup } = await backups()
    store.set('enpissant:games', JSON.stringify([saved('1', 'w', '1-0')]))
    store.set('enpissant:style', '{"x":1}')
    store.set('enpissant:learn', '{broken')
    store.set('other:thing', 'stays')
    const text = await makeBackup(7)
    store.clear()
    store.set('enpissant:puzzles', '{"solved":3}')
    store.set('other:thing', 'stays')
    const b = readBackup(text)!
    expect(b.savedAt).toBe(7)
    expect(await restoreBackup(b)).toBe(true)
    expect([...store.keys()].sort()).toEqual(['enpissant:games', 'enpissant:style', 'other:thing'])
  })
  it('changes nothing when it does not fit', async () => {
    const { readBackup, restoreBackup } = await backups()
    store.set('enpissant:games', '[1]')
    const b = readBackup(JSON.stringify({ enpissant: 'backup', data: { style: {}, learn: 'x'.repeat(500) } }))!
    room = 100
    expect(await restoreBackup(b)).toBe(false)
    expect([...store]).toEqual([['enpissant:games', '[1]']])
  })
  it('refuses other files, and ignores what does not belong', async () => {
    const { readBackup } = await backups()
    for (const bad of ['', '{}', '[]', 'null', '{"enpissant":"style"}', '{"enpissant":"backup"}', '{"enpissant":"backup","data":5}']) expect(readBackup(bad), bad).toBeNull()
    const b = readBackup(JSON.stringify({ enpissant: 'backup', savedAt: 'x', data: { evil: 1, games: [] }, images: { 'my-a': 'https://example.com/x.png', '../x': 'data:image/png;base64,AAAA' } }))!
    expect(b).toEqual({ savedAt: 0, data: { games: '[]' }, images: {} })
  })
})

describe('setting up a position', () => {
  const all = { K: true, Q: true, k: true, q: true }
  it('writes the position down', () => {
    expect(buildFen(boardMap(DEFAULT_POSITION), 'w', all)).toBe(DEFAULT_POSITION)
    expect(buildFen(boardMap('4k3/8/8/8/8/8/8/4K3 w - - 0 1'), 'b', { K: false, Q: false, k: false, q: false })).toBe('4k3/8/8/8/8/8/8/4K3 b - - 0 1')
  })
  it('only allows castling with king and rook at home', () => {
    const map = boardMap('r3k3/8/8/8/8/8/8/4K2R w - - 0 1')
    expect((['K', 'Q', 'k', 'q'] as const).filter((r) => canCastle(map, r))).toEqual(['K', 'q'])
    expect(buildFen(map, 'w', all)).toBe('r3k3/8/8/8/8/8/8/4K2R w Kq - 0 1')
  })
  it('refuses more pieces than a set has', () => {
    const bad = (fen: string) => expect(() => { const r = checkFen(fen) as unknown; if (typeof r === 'string' || (r && typeof r === 'object' && ('error' in r || (r as { ok?: boolean }).ok === false))) throw new Error('refused') }, fen).toThrow()
    bad('4k3/8/8/8/8/P7/PPPPPPPP/4K3 w - - 0 1')
    bad('4k3/8/8/8/8/QQQQQQQQ/QQQQQQQQ/4K3 w - - 0 1')
  })
})
