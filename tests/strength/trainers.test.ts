import { Chess } from 'chess.js'
import { expect, it } from 'vitest'
import { winChance } from '../../src/coach/analyst'
import { LINES } from '../../src/learn/courses'
import { DRILLS } from '../../src/learn/drills'
import { judge, played, put, start, yourTurn } from '../../src/learn/practice'
import { engine } from './match'

const at = 4
const each = async <T>(items: T[], work: (e: ReturnType<typeof engine>, item: T) => Promise<void>) => {
  const queue = items.values()
  await Promise.all(
    Array.from({ length: at }, async () => {
      const e = engine()
      for (const item of queue) await work(e, item)
      e.dispose()
    }),
  )
}

it('the opening courses only teach sound moves', { timeout: 600_000 }, async () => {
  const bad: string[] = []
  await each(LINES, async (e, line) => {
    const chess = new Chess()
    let before = 30
    for (const { san } of line.plies) {
      const mover = chess.turn()
      const best = before
      chess.move(san)
      const r = await e.search({ startFen: chess.fen(), moves: [], fresh: true, limit: { nodes: 150_000 } })
      before = r.score
      const lost = winChance(best) - winChance(-r.score)
      // Openings are a matter of taste, blunders are not. The other side may go wrong a little more.
      if (lost > (mover === line.side ? 7 : 16)) bad.push(`${line.id}: ${chess.history().length}. ${san} drops from ${best} to ${-r.score}`)
    }
    if (winChance(-before) < 40) bad.push(`${line.id}: ends badly, ${-before}`)
  })
  expect(bad.sort()).toEqual([])
})

it('every endgame can really be won or held against the engine', { timeout: 600_000 }, async () => {
  const log: string[] = []
  const bad: string[] = []
  await each(DRILLS, async (e, drill) => {
    let p = start(drill)
    while (!p.over && p.moves.length < 160) {
      const mine = yourTurn(p)
      const r = await e.search({ startFen: drill.fen, moves: p.moves, limit: { nodes: 250_000 } })
      if (!mine && judge(p, r.score).slipped) bad.push(`${drill.id}: called a slip after ${p.moves.join(' ')} (${r.score})`)
      p = put(p, r.move!)
    }
    log.push(`${drill.id}: ${p.over?.text} (${played(p)} moves)`)
    if (!p.over?.ok) bad.push(`${drill.id}: ${p.over?.text ?? 'never ended'}`)
  })
  console.log(log.join('\n'))
  expect(bad).toEqual([])
})
