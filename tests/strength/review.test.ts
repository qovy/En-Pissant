import { writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { beforeAll, describe, expect, it } from 'vitest'
import { winChance } from '../../src/coach/analyst'
import { importPgn } from '../../src/core/pgn'
import { comment } from '../../src/review/comment'
import type { GradedMove } from '../../src/review/grade'
import { Review } from '../../src/review/review'
import { lies } from './lies'
import { bot, engine, match } from './match'

interface Judged {
  fen: string
  uci: string
  graded: GradedMove
  text: string
}

const PLIES = 30
const SEED = Number(process.env.SEED ?? 0)
let all: Judged[] = []
const accuracies: { elo: number; value: number }[] = []

const reviewed = (moves: string[]) =>
  new Promise<Review>((done, fail) => {
    const r = new Review(importPgn(moves.join(' ')), engine, 1)
    r.subscribe(() => (r.status === 'done' ? done(r) : r.status === 'error' && fail(new Error('engine failed'))))
  })

beforeAll(async () => {
  const levels = [400, 800, 1000, 1200, 1500, 1800, 2200, 2800]
  const jobs = levels.values()
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (const elo of jobs) {
        const { records } = await match(bot(elo), bot(elo), 1, { seed: elo + SEED })
        const r = await reviewed(records[0].moves.slice(0, PLIES))
        accuracies.push({ elo, value: (r.accuracy('w')! + r.accuracy('b')!) / 2 })
        const chess = new Chess()
        const played = r.ucis.map((u) => chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }))
        r.graded.forEach((graded, i) => {
          const prev = played[i - 1]
          const p = {
            fen: r.fens[i], uci: r.ucis[i], before: r.evals[i]!, after: r.evals[i + 1]!, graded: graded!,
            taken: prev?.captured ? { square: prev.to, type: prev.captured } : null,
          }
          all.push({ ...p, graded: graded!, text: comment(p).text })
        })
      }
    }),
  )
  if (process.env.OUT)
    writeFileSync(
      process.env.OUT,
      `${accuracies.map((a) => `${a.elo}: ${a.value.toFixed(1)}`).join('\n')}\n${all.map((j) => `${j.graded.grade} ${j.graded.loss.toFixed(1)} ${j.text}   {${j.fen}} ${j.uci}`).join('\n')}`,
    )
}, 200_000)

describe('a review tells the truth', () => {
  it('its comments say nothing the board contradicts', () => {
    expect(all.length).toBeGreaterThan(200)
    const found = all.flatMap((j) => {
      // Said to the player who moved, so the coach's lie detector can read it.
      const white = j.fen.split(' ')[1] === 'w'
      const text = j.text.replaceAll("White's", white ? 'your' : 'my').replaceAll("Black's", white ? 'my' : 'your')
      return lies({ kind: 'yours', text, fen: j.fen, uci: j.uci }).map((l) => `${l} | ${j.text} | ${j.fen} ${j.uci}`)
    })
    expect(found).toEqual([])
  })

  it('famous sacrifices are brilliant', async () => {
    const games: [string, string[]][] = [
      // Morphy's Opera Game, 1858.
      ['e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#', ['Rxd7', 'Qb8+']],
      // Legal's mate.
      ['e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#', ['Nxe5']],
    ]
    await Promise.all(
      games.map(async ([moves, expected]) => {
        const r = await reviewed(moves.split(' '))
        const found = moves.split(' ').filter((_, i) => r.graded[i]!.grade === 'brilliant')
        expect(found).toEqual(expected)
      }),
    )
  }, 60_000)

  it('stronger players get higher accuracy', () => {
    const mean = (l: typeof accuracies) => l.reduce((s, a) => s + a.value, 0) / l.length
    expect(mean(accuracies.filter((a) => a.elo >= 1500))).toBeGreaterThan(mean(accuracies.filter((a) => a.elo < 1500)) + 5)
  })

  it('a much deeper search agrees with its labels', async () => {
    const bad = all.filter((j) => ['mistake', 'blunder'].includes(j.graded.grade))
    const brilliant = all.filter((j) => j.graded.grade === 'brilliant')
    const fine = all.filter((j) => ['best', 'good', 'book'].includes(j.graded.grade))
    const sample = fine.filter((_, i) => i % Math.ceil(fine.length / 25) === 0)
    const picked = [...bad.slice(0, 25), ...brilliant, ...sample]
    const deep = new Map<Judged, number>()
    const queue = picked.values()
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        const e = engine()
        for (const j of queue) {
          const limit = { nodes: 1_200_000 }
          const best = await e.search({ startFen: j.fen, moves: [], limit })
          const c = new Chess(j.fen)
          c.move({ from: j.uci.slice(0, 2), to: j.uci.slice(2, 4), promotion: j.uci[4] })
          const now = c.isGameOver() ? (c.isCheckmate() ? 9999 : 0) : -(await e.search({ startFen: j.fen, moves: [j.uci], limit })).score
          deep.set(j, best.move === j.uci ? 0 : winChance(best.score) - winChance(now))
        }
        e.dispose()
      }),
    )
    const show = (l: Judged[]) => l.map((j) => `${j.graded.grade} ${j.graded.loss.toFixed(1)} deep ${deep.get(j)!.toFixed(1)} ${j.fen} ${j.uci}`).join('\n')
    const falseAlarms = bad.slice(0, 25).filter((j) => deep.get(j)! < 5)
    const missed = sample.filter((j) => deep.get(j)! >= 10)
    const dud = brilliant.filter((j) => deep.get(j)! >= 5)
    if (process.env.OUT)
      writeFileSync(
        `${process.env.OUT}.deep`,
        `bad ${Math.min(25, bad.length)}, false ${falseAlarms.length}\nfine ${sample.length}, missed ${missed.length}\nbrilliant ${brilliant.length}, duds ${dud.length}\n${show([...falseAlarms, ...missed, ...brilliant])}\n`,
      )
    expect(bad.length).toBeGreaterThan(10)
    expect(falseAlarms.length / Math.min(25, bad.length), show(falseAlarms)).toBeLessThanOrEqual(0.05)
    expect(missed.length / sample.length, show(missed)).toBeLessThanOrEqual(0.05)
    expect(show(dud)).toBe('')
  }, 200_000)
})
