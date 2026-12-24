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
  await context.setOffline(true)
  await page.reload()
  await start(page, { vs: 'White' })
  await play(page, 'e2e4')
  await expect(page.getByTestId('moves').getByRole('button')).toHaveCount(2, { timeout: 15_000 })
  await page.getByRole('button', { name: 'Leave and set up a new game' }).click()
  await page.getByRole('button', { name: 'Leave game' }).click()
  await page.getByText('Coach', { exact: true }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await page.getByRole('button', { name: 'Hint' }).click()
  await expect(page.getByRole('button', { name: 'Which piece?' })).toBeVisible({ timeout: 15_000 })
})
