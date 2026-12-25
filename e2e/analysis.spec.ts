import { board, click, expect, play, START, test } from './helpers'

test('any moves can be tried, with the engine watching', async ({ page }) => {
  await page.goto('/#/analysis')
  await expect(page.getByText(/Stockfish, depth/)).toBeVisible({ timeout: 20_000 })
  await play(page, 'f2f3 e7e5 g2g4')
  // Mate in one is found and shown.
  await expect(page.getByRole('button', { name: /Qh4#/ }).first().or(page.getByText('Qh4#').first())).toBeVisible({ timeout: 20_000 })
  await page.reload()
  await expect(board(page)).toHaveAttribute('data-fen', /^rnbqkbnr\/pppp1ppp\/8\/4p3\/6P1\/5P2/)
})

test('a position is set up by hand and played on', async ({ page }) => {
  await page.goto('/#/analysis')
  await page.getByRole('button', { name: 'Set up' }).click()
  const setup = page.getByTestId('setup')
  // Board and pieces are both in reach without scrolling, also on a phone.
  await expect(board(page)).toBeInViewport({ ratio: 1 })
  await expect(setup.getByRole('button', { name: 'Black pawn' })).toBeInViewport({ ratio: 1 })
  await setup.getByRole('button', { name: 'Empty' }).click()
  await setup.getByRole('button', { name: 'White king' }).click()
  await click(page, 'e1')
  // One king is not enough.
  await expect(setup.getByRole('button', { name: 'Analyse' })).toBeDisabled()
  await setup.getByRole('button', { name: 'Black king' }).click()
  await click(page, 'e8')
  await setup.getByRole('button', { name: 'White queen' }).click()
  await click(page, 'd1')
  await click(page, 'a1')
  await setup.getByRole('button', { name: 'Remove' }).click()
  await click(page, 'a1')
  await setup.getByRole('button', { name: 'Analyse' }).click()
  await expect(board(page)).toHaveAttribute('data-fen', '4k3/8/8/8/8/8/8/3QK3 w - - 0 1')
  await page.getByRole('button', { name: 'Play here' }).click()
  await expect(page.getByText('Starting from your imported position')).toBeVisible()
})

test('leaving the set-up changes nothing', async ({ page }) => {
  await page.goto('/#/analysis')
  await page.getByRole('button', { name: 'Set up' }).click()
  await page.getByRole('button', { name: 'Empty' }).click()
  await page.getByRole('button', { name: 'Back without changes' }).click()
  await expect(board(page)).toHaveAttribute('data-fen', START)
})
