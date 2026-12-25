import { readFile } from 'node:fs/promises'
import { click, expect, test } from './helpers'
import { LOST, seed, WON } from './seed'

/** Thirty short games, no two the same. */
const quiet = (i: number) => LOST.replace('Rival', `Rival${i}`).replace(/1\. e4.*#/, `1. ${['a3', 'a4', 'b3', 'g3', 'h3', 'h4'][i % 6]} ${['a6', 'a5', 'b6', 'g6', 'h6'][Math.floor(i / 6)]} 2. Nf3 Nf6 3. Nc3 Nc6 4. e4 e5 5. Bb5 Bb4`)

test('the engine checks a game and the report tells what it found', async ({ page }) => {
  await seed(page)
  await page.goto('/#/report')
  await expect(page.getByTestId('report-accuracy')).toHaveText('55.5')
  await expect(page.getByText('1 won')).toBeVisible()
  await page.getByRole('button', { name: 'Check it' }).click()
  await expect(page.getByText('2 checked')).toBeVisible({ timeout: 40_000 })
  await expect(page.getByTestId('trend')).toBeVisible()
  await expect(page.getByTestId('openings')).toContainText("Bishop's Opening")
  await page.getByText('Black', { exact: true }).click()
  await expect(page.getByTestId('report-accuracy')).toHaveText('55.5')
  await page.getByTestId('kinds').getByRole('button', { name: /Walked into checkmate/ }).click()
  await expect(page).toHaveURL(/theme-defensiveMove/)
})

test('your own mistakes are practised until they are right', async ({ page }) => {
  await seed(page)
  await page.goto('/#/mistakes')
  await page.getByRole('button', { name: /^Practise/ }).click()
  await expect(page.getByTestId('board')).toHaveAttribute('data-fen', /^r1bqkbnr\/pppp1ppp\/2n5\/4p2Q\/2B1P3/)
  await click(page, 'g7')
  await click(page, 'g6')
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('enpissant:digests')!).a.mistakes[0].step)).toBe(1)
  await page.goto('/#/home')
  await page.goto('/#/mistakes')
  await page.reload()
  await expect(page.getByText('coming back').locator('..')).toContainText('1')
})

test('a file full of games is added in one go', async ({ page }) => {
  await page.goto('/#/import')
  const many = Array.from({ length: 30 }, (_, i) => quiet(i)).concat(WON).join('\n\n')
  await page.locator('input[type=file]').setInputFiles({ name: 'games.pgn', mimeType: 'text/plain', buffer: Buffer.from(many) })
  const add = page.getByTestId('add-games')
  await expect(add.locator('option').first()).toHaveText('You (31 games)')
  await add.getByRole('button', { name: /Add them all/ }).click()
  await expect(add.getByRole('status')).toContainText('31 games added')
  await page.goto('/#/report')
  await expect(page.getByText('31 games')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Check the newest 10' })).toBeVisible()
  // Checking can be stopped, and what is done stays done.
  await page.getByRole('button', { name: 'Check the newest 10' }).click()
  await expect(page.getByText(/Checking game [2-9]/)).toBeVisible({ timeout: 40_000 })
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByText(/[1-9] checked/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Check the newest 10' })).toBeVisible()
})

test('a backup brings everything back', async ({ page }) => {
  await seed(page)
  await page.goto('/#/settings')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Back up' }).click()])
  expect(download.suggestedFilename()).toMatch(/^en-pissant-\d{4}-\d\d-\d\d\.json$/)
  const text = await readFile(await download.path(), 'utf8')
  expect(text).toContain('Rival')
  await page.evaluate(() => localStorage.setItem('enpissant:games', '[]'))
  await page.reload()
  const input = page.getByLabel('Restore a backup')
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"no":1}') })
  await expect(page.getByText('That file is not an En Pissant backup.')).toBeVisible()
  await input.setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Replace' }).click()])
  await page.goto('/#/import')
  await expect(page.getByText('Against Rival')).toBeVisible()
})
