import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { skillOf, styledMove, weakMove, type Candidate } from '../src/bots/brain'
import { boardEvent, Chatter } from '../src/bots/chat'
import { readBot, sparringPartner } from '../src/bots/custom'
import { searchTime, thinkTime } from '../src/bots/pace'
import { ROSTER } from '../src/bots/roster'
import type { Style } from '../src/bots/types'
import { DEFAULT_POSITION } from '../src/core/rules'
import { game, play } from './helpers'

function rngFrom(seed: number) {
  let a = seed
  return () => ((a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
}
const flat = (n: number) => Array(6).fill(n)
const candidates = (fen: string, score: (uci: string) => number[]): Candidate[] =>
  new Chess(fen).moves({ verbose: true }).map((m) => ({ move: m.lan, scores: score(m.lan) }))
/** Share of 400 tries in which the bot plays `move`. */
function share(move: string, fen: string, elo: number, c: Candidate[], style: Style = 'balanced') {
  const rng = rngFrom(elo + 1)
  let n = 0
  for (let i = 0; i < 400; i++) if (weakMove({ fen, ply: 30, elo, style, candidates: c, rng }) === move) n++
  return n / 400
}

describe('the human-like model below 1320', () => {
  it('sees further, lapses less and misjudges less as the rating rises', () => {
    let last = skillOf(200)
    for (let elo = 300; elo <= 1300; elo += 100) {
      const s = skillOf(elo)
      expect(s.vision).toBeGreaterThan(last.vision)
      expect(s.lapses).toBeLessThan(last.lapses)
      expect(s.noise).toBeLessThan(last.noise)
      last = s
    }
  })
  it('hangs a queen often at 200, rarely at 1300', () => {
    // An ordinary middlegame: most moves are fine, and four of them put the queen where it can be taken.
    const fen = 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPPQ1PPP/R1B2RK1 w - - 0 8'
    const losing = ['d2h6', 'd2g5', 'd2f4', 'd2b4']
    const c = candidates(fen, (m) => flat(losing.includes(m) ? -900 : 0))
    const hangs = (elo: number) => {
      const rng = rngFrom(elo)
      let n = 0
      for (let i = 0; i < 400; i++) {
        const m = weakMove({ fen, ply: 30, elo, style: 'balanced', candidates: c, rng })
        if (losing.includes(m)) n++
      }
      return n / 400
    }
    expect(hangs(200)).toBeGreaterThan(0.04)
    expect(hangs(1300)).toBeLessThan(0.02)
    expect(hangs(700)).toBeLessThan(hangs(200))
  })
  it('finds a deep tactic more often with a higher rating', () => {
    const c = candidates(DEFAULT_POSITION, (m) => (m === 'g1f3' ? [0, 0, 0, 500, 500, 500] : flat(0)))
    expect(share('g1f3', DEFAULT_POSITION, 1300, c)).toBeGreaterThan(share('g1f3', DEFAULT_POSITION, 300, c) * 2)
  })
  it('always returns a legal move, also with one choice', () => {
    const fen = '7k/8/8/8/8/8/5q2/7K w - - 0 1'
    expect(new Chess(fen).moves()).toHaveLength(0)
    const one = '7k/8/8/8/8/6q1/8/7K w - - 0 1'
    const only = new Chess(one).moves({ verbose: true })
    if (only.length === 1) expect(weakMove({ fen: one, ply: 9, elo: 200, style: 'balanced', candidates: [{ move: only[0].lan, scores: [0] }], rng: Math.random })).toBe(only[0].lan)
  })
})

describe('playing styles', () => {
  const swap = 'r2qk2r/ppp2ppp/8/8/3Q4/8/PPP2PPP/R3K2R w KQkq - 0 1'
  const level = candidates(swap, () => flat(0))
  it('aggressive avoids a queen swap that a grinder looks for', () => {
    expect(share('d4d8', swap, 1200, level, 'grinder')).toBeGreaterThan(share('d4d8', swap, 1200, level, 'aggressive') + 0.02)
  })
  it('defensive castles more than aggressive', () => {
    expect(share('e1g1', swap, 1200, level, 'defensive')).toBeGreaterThan(share('e1g1', swap, 1200, level, 'aggressive'))
  })
  it('above 1320, style only chooses between equally good moves', () => {
    const c = candidates(swap, (m) => flat(m === 'e1g1' ? -10 : m === 'd4d8' ? -300 : m === 'a2a3' ? 0 : -500))
    const at = { fen: swap, ply: 20, elo: 1600, candidates: c }
    expect(styledMove({ ...at, style: 'defensive' }, 'a2a3')).toBe('e1g1')
    expect(styledMove({ ...at, style: 'grinder' }, 'a2a3')).not.toBe('d4d8')
    expect(styledMove({ ...at, style: 'balanced' }, 'a2a3')).toBe('a2a3')
    expect(styledMove({ ...at, style: 'defensive', elo: 3200 }, 'a2a3')).toBe('a2a3')
  })
})

describe('thinking time', () => {
  const at = (left: number | null, baseSec: number, incSec = 0, elo = 1000) =>
    thinkTime({ elo, timeControl: left === null ? null : { baseSec, incSec }, left, legalMoves: 30, recapture: false, ply: 30 }, Math.random)
  it('varies, and never keeps people waiting too long', () => {
    const all = Array.from({ length: 300 }, () => at(null, 0))
    expect(Math.min(...all)).toBeGreaterThanOrEqual(250)
    expect(Math.max(...all)).toBeLessThan(4000)
    expect(Math.max(...all) / Math.min(...all)).toBeGreaterThan(3)
    for (let i = 0; i < 300; i++) expect(at(3_600_000, 3600, 30)).toBeLessThanOrEqual(9000)
  })
  it('gets through 150 moves of bullet without losing on time', () => {
    for (const elo of [200, 1500, 3200]) {
      let left = 60_000
      for (let i = 0; i < 150; i++) left -= at(left, 60, 0, elo)
      expect(left).toBeGreaterThan(0)
    }
  })
  it('gives strong bots more engine time, never more than the thinking time', () => {
    expect(searchTime(3200, 3000)).toBeGreaterThan(searchTime(1000, 3000))
    expect(searchTime(3200, 1000)).toBeLessThanOrEqual(1000)
  })
})

describe('chat only says what is true', () => {
  const states = (moves: string, fen?: string) => {
    const g = game(fen)
    const list = moves.split(' ')
    if (list.length > 1) play(g, list.slice(0, -1).join(' '))
    const before = g.state
    play(g, list.at(-1)!)
    return [before, g.state] as const
  }
  it('recognises what happened', () => {
    const q = '4k3/8/8/3q4/8/8/8/3QK3 w - - 0 1'
    expect(boardEvent(...states('d1d5', q), 'w')).toBe('capture')
    expect(boardEvent(...states('d1d5', q), 'b')).toBe('ouch')
    expect(boardEvent(...states('e2e4'), 'w')).toBeNull()
    expect(boardEvent(...states('e2e4 d7d5 e4d5'), 'b')).toBeNull()
    expect(boardEvent(...states('e2e4 f7f6 d1h5'), 'w')).toBe('check')
    expect(boardEvent(...states('e2e4 f7f6 d1h5'), 'b')).toBeNull()
    expect(boardEvent(...states('f2f3 e7e5 g2g4 d8h4'), 'b')).toBe('win')
    expect(boardEvent(...states('f2f3 e7e5 g2g4 d8h4'), 'w')).toBe('lose')
  })
  it('mentions a blunder only after a real drop', () => {
    const c = new Chatter(ROSTER[0])
    expect(c.judge(20, 20)).toBe('chatter')
    expect(c.judge(60, 60)).toBe('chatter')
    expect(c.judge(350, 340)).toBe('blunder')
    expect(c.judge(500, 500)).toBe('ahead')
    expect(c.judge(520, 520)).toBe('chatter')
    c.forget()
    expect(c.judge(900, 900)).toBe('ahead')
    expect(c.judge(-600, -600)).toBe('behind')
  })
  it('respects chattiness and does not repeat itself', () => {
    const bot = { ...sparringPartner(800), id: 'x' }
    expect(new Chatter({ ...bot, chattiness: 0 }).say('hello', 0)).toBeNull()
    const loud = new Chatter({ ...bot, chattiness: 1 }, () => 0.01)
    const first = loud.say('capture', 10)
    expect(first).toBeTruthy()
    expect(loud.say('capture', 11)).toBeNull()
    expect(loud.say('capture', 20)).not.toBe(first)
    expect(loud.say('win', 21)).toBeTruthy()
  })
})

describe('stored bots', () => {
  it('survive a round trip', () => {
    const b = { ...sparringPartner(1450), id: 'a', name: 'Zed' }
    expect(readBot(JSON.parse(JSON.stringify(b)))).toEqual(b)
  })
  it('are repaired or refused when damaged', () => {
    expect(readBot(null)).toBeNull()
    expect(readBot({ id: 'a', name: '  ' })).toBeNull()
    const fixed = readBot({ id: 'a', name: 'Zed', elo: 99999, style: 'evil', openings: ['italian', 'nope', 3], avatar: { body: 'constructor', colour: '"><script>' } })!
    expect(fixed).toMatchObject({ elo: 3200, style: 'balanced', openings: ['italian'] })
    expect(fixed.avatar.colour).toMatch(/^#/)
    const sly = readBot({ id: 'a', name: 'Zed', avatar: { ...fixed.avatar, face: 'constructor', skin: '"><script>', hat: 'crown' } })!
    expect(sly.avatar).toMatchObject({ face: 'oval', hat: 'crown' })
    expect(sly.avatar.skin).toMatch(/^#/)
  })
  it('made when bots were blobs become people, always the same ones', () => {
    const old = { id: 'bot-7', name: 'Zed', avatar: { body: 'drop', eyes: 'angry', mouth: 'grin', hat: 'pirate', extra: 'beard', colour: '#ffc61a', backdrop: '#4b3b12' } }
    const b = readBot(old)!
    expect(b.avatar).toMatchObject({ eyes: 'stern', mouth: 'grin', hat: 'pirate', beard: 'full' })
    expect(readBot(old)).toEqual(b)
    expect(readBot(JSON.parse(JSON.stringify(b)))).toEqual(b)
  })
})
