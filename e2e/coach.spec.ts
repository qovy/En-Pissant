import type { Page } from '@playwright/test'
import { board, click, expect, pieceOn, play, test } from './helpers'

const moves = (page: Page) => page.getByTestId('moves').getByRole('button')
const coach = (page: Page) => page.getByTestId('coach')

async function lesson(page: Page, { fen, help = 'A lot', elo = 600 }: { fen?: string; help?: string; elo?: number } = {}) {
  if (fen) {
    await page.goto('/#/import')
    await page.getByLabel('PGN or FEN').fill(fen)
    await page.getByRole('button', { name: 'Open' }).click()
  } else await page.goto('/#/play')
  await page.getByText('Coach', { exact: true }).click()
  await page.getByText('Sergeant Splash').click()
  await page.getByText(help, { exact: true }).click()
  await page.getByRole('slider', { name: 'Rating' }).fill(String(elo))
  await page.getByRole('button', { name: 'No clock' }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(coach(page)).toContainText('Boots on')
}
/** Two clicks, without waiting for the move to land, because the coach may hold it. */
async function tryMove(page: Page, m: string) {
  await click(page, m.slice(0, 2))
  await click(page, m.slice(2, 4))
}

// White to move. The queen on d1 can be thrown away on d5, which a pawn protects.
const LOOSE = '4k3/pp3ppp/4p3/3p4/8/8/PPP2PPP/3QK3 w - - 0 1'

test('warns before a blunder, and the move can be taken back or played', async ({ page }) => {
  await lesson(page, { fen: LOOSE, help: 'A little' })
  await tryMove(page, 'd1d5')
  await expect(coach(page)).toContainText('exd5 wins your queen for a pawn', { timeout: 15_000 })
  await expect(page.locator('[data-arrow="e6d5"]')).toBeAttached()
  await expect(moves(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Let me rethink' })).toBeInViewport()
  await page.getByRole('button', { name: 'Let me rethink' }).click()
  await expect(pieceOn(page, 'd1')).toBeAttached()
  await tryMove(page, 'd1d5')
  await page.getByRole('button', { name: 'Play it anyway' }).click()
  await expect(moves(page).first()).toHaveText('Qxd5')
})

test('hints go from a nudge to the piece to the move, and the move works', async ({ page }) => {
  await lesson(page, { fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1' })
  await page.getByRole('button', { name: 'Hint' }).click()
  await expect(coach(page)).toContainText('forced checkmate', { timeout: 15_000 })
  await page.getByRole('button', { name: 'Which piece?' }).click()
  await expect(page.locator('[data-guide="a1"]')).toBeAttached()
  await page.getByRole('button', { name: 'Which move?' }).click()
  await expect(coach(page)).toContainText('Ra8#. It is checkmate.')
  await expect(page.locator('[data-arrow="a1a8"]')).toBeAttached()
  await tryMove(page, 'a1a8')
  await expect(page.getByTestId('result')).toContainText('checkmate')
  await expect(coach(page)).toContainText('Victory')
})

test('plays, explains both moves, and survives a refresh and an undo', async ({ page }) => {
  await lesson(page)
  await tryMove(page, 'e2e4')
  await expect(moves(page)).toHaveCount(2, { timeout: 20_000 })
  await expect(coach(page)).toContainText('Your move:')
  await expect(coach(page)).toContainText(/My move: I played \w+/, { timeout: 15_000 })
  await page.reload()
  await page.getByRole('button', { name: 'Resume' }).first().click()
  await expect(coach(page)).toContainText('Back at your post')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(moves(page)).toHaveCount(0)
  await tryMove(page, 'd2d4')
  await expect(moves(page)).toHaveCount(2, { timeout: 20_000 })
})

test('the amount of help can change during the game', async ({ page }) => {
  await lesson(page, { help: 'A little' })
  await page.getByRole('button', { name: 'How much help' }).click()
  await page.getByRole('dialog').getByText('A lot', { exact: true }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await tryMove(page, 'e2e4')
  await expect(coach(page)).toContainText('Your move:', { timeout: 20_000 })
})

test('without its engine the coach says so and the board still works', async ({ page }) => {
  await page.route('**/engine/stockfish.js', (r) => r.fulfill({ status: 500, body: '' }))
  await page.goto('/#/play')
  await page.getByText('Coach', { exact: true }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(coach(page)).toContainText('could not load my chess engine', { timeout: 40_000 })
  await play(page, 'h2h3')
  await expect(board(page)).toBeVisible()
})
