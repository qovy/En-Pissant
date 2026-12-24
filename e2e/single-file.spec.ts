import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { click, expect, test } from './helpers'

const file = resolve('dist-single/index.html')

test('the single-file version plays Stockfish straight from disk, using no network', async ({ page }) => {
  test.skip(!existsSync(file), 'Run "npm run build:single" first')
  const requests: string[] = []
  page.on('request', (r) => /^https?:/.test(r.url()) && requests.push(r.url()))
  await page.goto(`file://${file}`)
  await page.getByText('Stockfish (1320)').click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await click(page, 'e2')
  await click(page, 'e4')
  await expect(page.getByTestId('moves').getByRole('button')).toHaveCount(2, { timeout: 15_000 })
  expect(requests).toEqual([])
})
