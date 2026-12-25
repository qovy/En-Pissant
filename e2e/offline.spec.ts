import { expect, play, start, test } from './helpers'

test.use({ serviceWorkers: 'allow' })

test('after one visit the app, bots and coach work with no connection', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  // The first visit finishes saving files in the background.
  await expect
    .poll(() => page.evaluate(async () => {
      for (const k of await caches.keys())
        for (const r of await (await caches.open(k)).keys()) if (r.url.includes('stockfish.wasm')) return true
      return false
    }))
    .toBe(true)
  await page.goto('/#/puzzles')
  await expect(page.getByTestId('puzzle-count')).toContainText('All of them are saved on this device.', { timeout: 30_000 })
  await page.goto('/#/style')
  await page.getByRole('button', { name: 'Night drive', exact: true }).click()
  await page.getByLabel('Name for this style').fill('Mine')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Mine', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Museum', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.goto('/#/home')
  await start(page, { vs: 'White' })
  await play(page, 'e2e4')
  await expect(page.getByTestId('moves').getByRole('button')).toHaveCount(2, { timeout: 15_000 })
  await page.getByRole('button', { name: 'Leave and set up a new game' }).click()
  await page.getByRole('button', { name: 'Leave game' }).click()
  await page.getByText('Coach', { exact: true }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await page.getByRole('button', { name: 'Hint' }).click()
  await expect(page.getByRole('button', { name: 'Which piece?' })).toBeVisible({ timeout: 15_000 })
  await page.goto('/#/import')
  await page.getByLabel('PGN or FEN').fill('1. f3 e5 2. g4 Qh4# 0-1')
  await page.getByRole('button', { name: 'Open' }).click()
  await page.getByRole('button', { name: 'Review this game' }).click()
  await expect(page.getByTestId('opening')).toContainText('Barnes Opening')
  await expect(page.getByTestId('accuracy-w')).not.toHaveText('–', { timeout: 30_000 })

  // So is everything in Learn, though it was never opened either.
  await page.goto('/#/learn/explorer')
  await expect(page.getByTestId('total')).toContainText('games reached this position', { timeout: 15_000 })
  await expect(page.getByText(/Stockfish likes/)).toBeVisible({ timeout: 15_000 })
  await page.goto('/#/learn/board')
  await expect(page.getByTestId('lesson-text')).toBeVisible()

  // Puzzles never opened before are there too, daily one included.
  for (const path of ['daily', 'rated', 'theme-fork', 'theme-smotheredMate']) {
    await page.goto(`/#/puzzles/${path}`)
    await expect(page.getByTestId('trainer')).toContainText('Find the best move')
    await page.getByRole('button', { name: 'Solution' }).click()
    await expect(page.getByTestId('trainer')).toContainText('That was the solution.', { timeout: 20_000 })
  }
})
