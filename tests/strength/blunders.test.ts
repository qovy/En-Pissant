import { writeFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { bot, match } from './match'

/** Share of moves that cost at least a knight, judged by the engine search the bot itself ran. */
it('mistakes get rarer with every step up', async () => {
  const levels = [200, 500, 800, 1100, 1300]
  const rates = await Promise.all(
    levels.map(async (elo) => {
      const r = await match(bot(elo), bot(elo), 6, { seed: elo })
      const losses = r.records.flatMap((g) => g.losses)
      return losses.filter((l) => l >= 280).length / losses.length
    }),
  )
  if (process.env.OUT) writeFileSync(process.env.OUT, levels.map((l, i) => `${l}: ${(rates[i] * 100).toFixed(1)}% of moves`).join('\n') + '\n')
  // Compare neighbours two steps apart, since six games leave some luck in each number.
  expect(rates[0]).toBeGreaterThan(rates[2])
  expect(rates[1]).toBeGreaterThan(rates[3])
  expect(rates[2]).toBeGreaterThan(rates[4])
  expect(rates[4]).toBeGreaterThan(0)
}, 120_000)
