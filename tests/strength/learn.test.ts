import { expect, it } from 'vitest'
import { winChance } from '../../src/coach/analyst'
import { LESSONS } from '../../src/learn/lessons'
import { advance, alsoNow, begin, open, wanted } from '../../src/learn/run'
import { engine } from './match'

const ONLY = process.env.ONLY?.split(',')
const NODES = Number(process.env.NODES ?? 400_000)
const plain = (s: string) => s.replace(/[+#]/g, '')

/**
 * Checks what the lessons say with a long, full-strength search: each move to find is the best one, no other
 * move is nearly as good unless the lesson accepts it, and claims about who is winning are true.
 */
it('Stockfish agrees with every lesson', { timeout: 1_800_000 }, async () => {
  const jobs = LESSONS.flatMap((l) => l.steps.map((s, i) => ({ s, at: `${l.id} ${i + 1}` }))).filter(({ at }) => !ONLY || ONLY.includes(at.split(' ')[0]))
  const queue = jobs.values()
  const bad: string[] = []
  let checked = 0
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      const e = engine()
      const look = async (fen: string, lines = 3) => {
        const r = await e.search({ startFen: fen, moves: [], lines, fresh: true, limit: { nodes: NODES } })
        return r.lines.map((l) => ({ san: plain(open(fen).move({ from: l.move.slice(0, 2), to: l.move.slice(2, 4), promotion: l.move[4] }).san), score: l.score }))
      }
      const after = async (fen: string, san: string) => {
        const c = open(fen)
        c.move(san)
        if (c.isCheckmate()) return 10_000
        return c.isGameOver() ? 0 : -(await look(c.fen(), 1))[0].score
      }
      for (const { s, at } of queue) {
        if (s.kind === 'find') {
          let run = begin(s)
          while (!run.done) {
            const san = wanted(run)
            if (san) {
              checked++
              const top = await look(run.fen)
              const fine = [plain(san), ...alsoNow(run).map(plain)]
              if (!top[0]) { bad.push(`${at}: no move found in ${run.fen}`); break }
              const best = top[0].score
              const mine = await after(run.fen, san)
              const lost = winChance(best) - winChance(mine)
              if (lost > (s.told ? 15 : 5)) bad.push(`${at}: ${san} (${mine}) but ${top.map((t) => `${t.san} ${t.score}`).join(', ')}`)
              const c = open(run.fen)
              c.move(san)
              if (!s.told)
                for (const t of top)
                  if (!fine.includes(t.san)) {
                    // A checkmate anywhere is accepted by the app itself. A slower mate is not the answer asked for.
                    const t2 = open(run.fen)
                    t2.move(t.san)
                    const mates = t2.isCheckmate()
                    const slower = mine > 9000 && t.score < mine
                    if (!mates && !slower && winChance(mine) - winChance(t.score) < 12) bad.push(`${at}: ${t.san} (${t.score}) is about as good as ${san} (${mine})`)
                  }
              if (!s.told) for (const a of alsoNow(run)) {
                const v = await after(run.fen, a).catch(() => null)
                if (v !== null && winChance(mine) - winChance(v) > 12) bad.push(`${at}: accepts ${a} (${v}), worse than ${san} (${mine})`)
              }
            }
            run = advance(run)
          }
        }
        for (const claim of s.proof?.split(';').map((x) => x.trim()) ?? []) {
          const [word, san] = claim.split(' ')
          const c = open(s.fen)
          if (!/^([wb]>|=|best|bad)/.test(word)) continue
          checked++
          const top = await look(s.fen, 2)
          const white = top[0].score * (c.turn() === 'w' ? 1 : -1)
          const n = Number(word.replace(/\D/g, ''))
          const ok = word[0] === 'w' ? white > n : word.startsWith('b>') ? white < -n : word[0] === '=' ? Math.abs(white) <= n : null
          if (ok === false) bad.push(`${at}: "${claim}" but White has ${white}`)
          if (ok === null) {
            const v = await after(s.fen, san)
            const lost = winChance(top[0].score) - winChance(v)
            if (word === 'best' ? lost > 3 : lost < 12) bad.push(`${at}: "${claim}" but it scores ${v} against ${top[0].san} ${top[0].score}`)
          }
        }
      }
      e.dispose()
    }),
  )
  console.log(`${checked} moves and claims checked`)
  expect(bad.sort()).toEqual([])
})
