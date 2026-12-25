import { board, click, drag, expect, pieceOn, play, start, START, test } from './helpers'

const moves = (page: import('@playwright/test').Page) => page.getByTestId('moves').getByRole('button')

/**
 * Keeps the engine from loading until told otherwise, so a test can queue premoves in peace. Use a
 * first move that is in no opening book, or the bot answers from memory.
 */
async function holdEngine(page: import('@playwright/test').Page) {
  let release = () => {}
  const gate = new Promise<void>((r) => (release = r))
  await page.route('**/engine/stockfish.js', async (route) => {
    await gate
    await route.continue()
  })
  return release
}

test('The bot answers, and undo takes back both moves', async ({ page }) => {
  await start(page, { vs: 'White' })
  await play(page, 'e2e4')
  await expect(moves(page)).toHaveCount(2, { timeout: 15_000 })
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(board(page)).toHaveAttribute('data-fen', START)
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled()
})

test('undo while the bot is thinking takes back only your move', async ({ page }) => {
  await start(page, { vs: 'White' })
  await play(page, 'e2e4')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(board(page)).toHaveAttribute('data-fen', START)
  await page.waitForTimeout(1500)
  await expect(board(page)).toHaveAttribute('data-fen', START)
})

test('as Black, the bot opens and the board faces you', async ({ page }) => {
  await start(page, { vs: 'Black' })
  await expect(board(page)).toHaveAttribute('data-orientation', 'b')
  await expect(moves(page)).toHaveCount(1, { timeout: 15_000 })
  await play(page, 'e7e5')
})

test('several premoves are queued, shown, and played in order', async ({ page }) => {
  const release = await holdEngine(page)
  await start(page, { vs: 'White' })
  await play(page, 'a2a3')
  await drag(page, 'h2', 'h3')
  await click(page, 'g2')
  await click(page, 'g3')
  await expect(page.getByText('2 premoves queued')).toBeVisible()
  await expect(pieceOn(page, 'h3')).toBeAttached()
  await expect(page.locator('[data-premove]')).toHaveCount(4)
  release()
  await expect(moves(page)).toHaveCount(6, { timeout: 20_000 })
  expect(await moves(page).allTextContents()).toEqual(['a3', expect.any(String), 'h3', expect.any(String), 'g3', expect.any(String)])
})

test('an impossible premove is dropped', async ({ page }) => {
  const release = await holdEngine(page)
  await start(page, { vs: 'White' })
  await play(page, 'h2h3')
  await drag(page, 'e2', 'd3')
  await drag(page, 'a1', 'a5')
  await expect(page.getByText('2 premoves queued')).toBeVisible()
  release()
  await expect(moves(page)).not.toHaveCount(1, { timeout: 15_000 })
  await expect(page.getByText(/premoves? queued/)).toHaveCount(0)
  await expect(pieceOn(page, 'a1')).toBeAttached()
})

test('premoves can be cancelled', async ({ page }) => {
  // An engine that never arrives keeps the bot thinking, and 1. h3 is in no opening book.
  await page.route('**/engine/stockfish.js', () => {})
  await start(page, { vs: 'White' })
  await play(page, 'h2h3')
  await drag(page, 'd2', 'd4')
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(pieceOn(page, 'd2')).toBeAttached()
  await drag(page, 'd2', 'd4')
  await expect(pieceOn(page, 'd4')).toBeAttached()
  await click(page, 'h5', { button: 'right' })
  await expect(pieceOn(page, 'd2')).toBeAttached()
})

test('the bot declines a draw when it is winning', async ({ page }) => {
  await start(page, { vs: 'White', fen: 'q3k3/pppp4/8/8/8/8/PPP5/1K6 b - - 0 1' })
  await expect(moves(page)).toHaveCount(1, { timeout: 15_000 })
  await page.getByRole('button', { name: 'Draw' }).click()
  await expect(page.getByText('Draw declined')).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: 'Draw' }).click()
  await expect(page.getByText('Play a few more moves before asking again.')).toBeVisible()
})

test('a premove still plays after pausing and resuming', async ({ page }) => {
  const release = await holdEngine(page)
  await start(page, { vs: 'White' })
  await play(page, 'h2h4')
  await drag(page, 'a2', 'a3')
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Resume' }).first().click()
  release()
  await expect(moves(page)).not.toHaveCount(1, { timeout: 15_000 })
  await expect(page.getByTestId('moves')).toContainText('a3')
})

test('the bot accepts a draw in a lost position', async ({ page }) => {
  await start(page, { vs: 'White', fen: 'k7/8/8/8/8/8/PP6/KQQ5 b - - 0 1' })
  await expect(moves(page)).toHaveCount(1, { timeout: 15_000 })
  await page.getByRole('button', { name: 'Draw' }).click()
  await expect(page.getByTestId('result')).toContainText('Both sides agreed', { timeout: 10_000 })
})

test('a game survives a refresh and the bot carries on', async ({ page }) => {
  await start(page, { vs: 'White', time: '3 + 2' })
  await play(page, 'e2e4')
  await page.reload()
  await page.getByRole('button', { name: 'Resume' }).first().click()
  await expect(moves(page)).toHaveCount(2, { timeout: 15_000 })
})

test('a missing engine is reported and can be retried', async ({ page: _ , browser }) => {
  const page = await browser.newPage()
  await page.route('**/engine/stockfish.js', (r) => r.abort())
  await start(page, { vs: 'White' })
  await play(page, 'h2h3')
  await expect(page.getByRole('alert')).toContainText('could not load its chess engine')
  await page.unroute('**/engine/stockfish.js')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(moves(page)).toHaveCount(2, { timeout: 15_000 })
  await page.close()
})
