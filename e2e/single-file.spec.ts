import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { click, expect, test } from './helpers'

const file = resolve('dist-single/index.html')

test('the single-file version plays bots straight from disk, using no network', async ({ page }) => {
  test.skip(!existsSync(file), 'Run "npm run build:single" first')
  const requests: string[] = []
  page.on('request', (r) => /^https?:/.test(r.url()) && requests.push(r.url()))
  await page.goto(`file://${file}`)
  await page.getByText('Bot', { exact: true }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await click(page, 'e2')
  await click(page, 'e4')
  await expect(page.getByTestId('moves').getByRole('button')).toHaveCount(2, { timeout: 15_000 })
  await page.getByRole('button', { name: 'Leave and set up a new game' }).click()
  await page.getByRole('button', { name: 'Leave game' }).click()
  await page.getByText('Coach', { exact: true }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await page.getByRole('button', { name: 'Hint' }).click()
  await expect(page.getByRole('button', { name: 'Which piece?' })).toBeVisible({ timeout: 15_000 })
  await page.goto(`file://${file}#/import`)
  await page.getByLabel('PGN or FEN').fill('1. f3 e5 2. g4 Qh4# 0-1')
  await page.getByRole('button', { name: 'Open' }).click()
  await page.getByRole('button', { name: 'Review this game' }).click()
  await expect(page.getByTestId('opening')).toContainText('Barnes Opening')
  await expect(page.getByTestId('accuracy-w')).not.toHaveText('–', { timeout: 30_000 })
  await page.goto(`file://${file}#/puzzles`)
  await expect(page.getByTestId('puzzle-count')).toContainText('All of them are saved on this device.')
  await page.goto(`file://${file}#/puzzles/rated`)
  await expect(page.getByTestId('trainer')).toContainText('Find the best move')
  await page.getByRole('button', { name: 'Solution' }).click()
  await expect(page.getByTestId('trainer')).toContainText('That was the solution.', { timeout: 20_000 })
  expect(requests).toEqual([])
})
