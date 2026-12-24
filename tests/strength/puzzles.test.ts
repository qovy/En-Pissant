import { readFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import type { Bot } from '../../src/bots/types'
import { answer, begin, reply, wanted, type Puzzle } from '../../src/puzzles/attempt'
import { botSolves } from '../../src/puzzles/race'
import { parseChunk, type PuzzleIndex } from '../../src/puzzles/source'
import { bot, engine, seeded } from './match'

const DIR = 'public/puzzles'
const index: PuzzleIndex = JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8'))
const all = index.chunks.flatMap((c) => parseChunk(readFileSync(`${DIR}/${c.file}`, 'utf8'), index.themes))
const rng = seeded(Number(process.env.SEED ?? 1))
const some = (list: Puzzle[], n: number) => Array.from({ length: n }, () => list[Math.floor(rng() * list.length)])

/** Runs the jobs on four engines at once. */
async function each<T>(jobs: T[], work: (e: ReturnType<typeof engine>, job: T) => Promise<void>) {
  const rest = jobs.values()
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      const e = engine()
      for (const job of rest) await work(e, job)
      e.dispose()
    }),
  )
}

describe('the shipped puzzles', () => {
  it('has what was promised: 50,000 or more, from easy to very hard, in every theme', () => {
    expect(all.length).toBe(index.total)
    expect(all.length).toBeGreaterThanOrEqual(50_000)
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length)
    for (let r = 500; r < 2900; r += 100) expect(all.filter((p) => p.rating >= r && p.rating < r + 100).length, `${r}`).toBeGreaterThan(200)
  })

  it('has the right answers, according to the engine', { timeout: 240_000 }, async () => {
    const wrong: string[] = []
    const sample = some(all, 160)
    await each(sample, async (e, p) => {
      let a = reply(begin(p))
      while (!a.solved) {
        const uci = wanted(a)!
        const best = await e.search({ startFen: a.fen, moves: [], limit: { nodes: 400_000 } })
        if (best.move !== uci) {
          // Another first choice is fine as long as the listed move wins as well.
          const c = new Chess(a.fen)
          c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
          const listed = c.isCheckmate() ? 10_000 : -(await e.search({ startFen: c.fen(), moves: [], limit: { nodes: 400_000 } })).score
          if (listed < Math.min(best.score - 150, 500)) wrong.push(`${p.id} (${p.rating}) ${uci}: ${listed}, but ${best.move} gives ${best.score}`)
        }
        a = reply(answer(a, uci)!)
      }
    })
    console.log(`${sample.length} puzzles checked, ${wrong.length} doubtful`, wrong)
    // A short search misjudges a few of the hardest ones.
    expect(wrong.length).toBeLessThanOrEqual(sample.length * 0.03)
  })

  it('stronger bots solve more', { timeout: 240_000 }, async () => {
    const sample = some(all.filter((p) => p.rating >= 800 && p.rating < 2000), 60)
    const solved: Record<number, number> = { 500: 0, 1100: 0, 1700: 0, 2600: 0 }
    const jobs = Object.keys(solved).flatMap((elo) => sample.map((p) => ({ elo: Number(elo), p })))
    await each(jobs, async (e, { elo, p }) => {
      if (await botSolves(e, bot(elo) as Bot, p, rng)) solved[elo]++
    })
    console.log(`Solved of ${sample.length}:`, solved)
    expect(solved[500]).toBeLessThan(solved[1100])
    expect(solved[1100]).toBeLessThan(solved[1700])
    expect(solved[1700]).toBeLessThan(solved[2600])
    expect(solved[2600]).toBeGreaterThan(sample.length * 0.75)
  })
})
