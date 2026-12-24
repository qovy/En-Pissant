import type { Page } from '@playwright/test'
import { board, click, expect, pieceOn, test } from './helpers'

/**
 * Forty easy puzzles served in place of the real files, so the tests know every answer: 1... b6 2. Ra8#.
 */
const FILE = Array.from({ length: 40 }, (_, i) => `t${i}|6k1/1p3ppp/8/8/8/8/5PPP/R5K1 b - -|b7b6 a1a8|${500 + i * 60}|0,1`).join('\n')
const INDEX = { version: 'test', total: 40, themes: ['backRankMate', 'mateIn1'], chunks: [{ file: 'x.txt', from: 1200, count: 40, themes: [40, 40] }] }

async function open(page: Page, path = '#/puzzles') {
  await page.route('**/puzzles/index.json', (r) => r.fulfill({ json: INDEX }))
  await page.route(/puzzles\/x\.txt/, (r) => r.fulfill({ body: FILE, contentType: 'text/plain' }))
  await page.goto(`/${path}`)
}
const ready = (page: Page) => expect(pieceOn(page, 'b6')).toBeAttached()
async function solve(page: Page) {
  await ready(page)
  await expect(board(page)).toHaveAttribute('data-playable', 'true')
  await click(page, 'a1')
  await click(page, 'a8')
}
async function fail(page: Page) {
  await ready(page)
  await expect(board(page)).toHaveAttribute('data-playable', 'true')
  await click(page, 'g1')
  await click(page, 'h1')
}

test('rated puzzles: solve, miss, hint, and the rating follows', async ({ page }) => {
  await open(page)
  await expect(page.getByTestId('hub-rating')).toContainText('1000')
  await page.getByRole('button', { name: /^Solve puzzles/ }).click()
  const trainer = page.getByTestId('trainer')
  await expect(trainer).toContainText('Find the best move for White.')
  await solve(page)
  await expect(trainer).toContainText('Solved!')
  await expect(trainer).toContainText('Back-rank mate, Mate in 1')
  const up = Number(await page.getByTestId('puzzle-rating').innerText())
  expect(up).toBeGreaterThan(1000)

  // Enter goes straight on.
  await page.keyboard.press('Enter')
  await expect(trainer).toContainText('Find the best move')
  await fail(page)
  await expect(trainer).toContainText('That is not it.')
  await expect(trainer).toContainText('Not quite. Try something else.')
  await expect(page.getByTestId('gain')).toContainText('-')
  const down = Number(await page.getByTestId('puzzle-rating').innerText())
  expect(down).toBeLessThan(up)
  // Finding it later is practice, not points.
  await solve(page)
  await expect(trainer).toContainText('Got there in the end.')
  await expect(trainer).toContainText('This one will come back tomorrow.')
  await expect(page.getByTestId('puzzle-rating')).toHaveText(String(down))

  await page.getByRole('button', { name: 'Next puzzle' }).click()
  await ready(page)
  await page.getByRole('button', { name: 'Hint' }).click()
  await expect(page.locator('[data-guide="a1"]')).toBeAttached()
  await page.getByRole('button', { name: 'Show the move' }).click()
  await expect(page.locator('[data-arrow="a1a8"]')).toBeAttached()
  await page.getByRole('button', { name: 'Solution' }).click()
  await expect(trainer).toContainText('That was the solution.')
  await page.getByRole('button', { name: 'Look closer in the review' }).click()
  await expect(page.getByTestId('summary')).toBeVisible()

  await page.goto('/#/puzzles')
  await page.reload()
  await expect(page.getByTestId('hub-rating')).not.toContainText('1000')
  await expect(page.getByRole('button', { name: /^Second chances/ })).toContainText('2 waiting')
})

test('missed puzzles come back the next day', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 4, 4, 10) })
  await open(page, '#/puzzles/rated')
  await fail(page)
  await page.goto('/#/puzzles')
  await expect(page.getByRole('button', { name: /^Second chances/ })).toContainText('1 waiting')
  await page.clock.setFixedTime(new Date(2026, 4, 5, 9))
  await page.reload()
  await page.getByRole('button', { name: /^Second chances/ }).click()
  await expect(page.getByTestId('trainer')).toContainText('1 of 1')
  await page.clock.resume()
  await solve(page)
  await page.getByRole('button', { name: 'Next puzzle' }).click()
  await expect(page.getByTestId('trainer')).toContainText('That was the last one.')
  await page.getByRole('button', { name: 'All puzzles' }).last().click()
  await expect(page.getByRole('button', { name: /^Second chances/ })).toContainText('1 waiting')
})

test('the daily puzzle counts once, and themes do not touch the rating', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: /^Today's puzzle/ }).click()
  await solve(page)
  await page.getByRole('button', { name: 'On to rated puzzles' }).click()
  await expect(page.getByRole('heading', { name: 'Rated puzzles' })).toBeVisible()
  await page.getByRole('button', { name: 'All puzzles' }).click()
  await expect(page.getByRole('button', { name: /^Today's puzzle/ })).toContainText('Solved, 1 day in a row')
  await page.getByRole('button', { name: /^Today's puzzle/ }).click()
  await expect(page.getByTestId('trainer')).toContainText('just for fun')
  await page.goto('/#/puzzles')

  await page.getByRole('button', { name: /^Back-rank mate/ }).click()
  await expect(page.getByTestId('trainer')).toContainText('Practice does not change your rating.')
  await solve(page)
  await expect(page.getByTestId('trainer')).toContainText('Solved!')
  await page.goto('/#/puzzles')
  await expect(page.getByTestId('hub-rating')).toContainText('1000')
  await expect(page.getByRole('button', { name: /^Back-rank mate/ })).toContainText('100%')
})

test('rush: misses cost time, and the best score is kept', async ({ page }) => {
  await page.clock.install()
  await open(page, '#/puzzles/rush-3')
  await page.getByRole('button', { name: 'Start' }).click()
  const me = page.getByTestId('race-you')
  await expect(me).toContainText('0')
  await page.clock.resume()
  await solve(page)
  await expect(me.getByLabel('1 solved')).toBeVisible()
  await fail(page)
  await expect(me.getByRole('timer')).toContainText('2:4')
  await page.clock.fastForward(200_000)
  await expect(page.getByTestId('race-result')).toContainText('1 solved')
  await expect(page.getByTestId('race-result')).toContainText('A new best!')
  await page.getByRole('button', { name: 'All puzzles' }).click()
  await expect(page.getByRole('button', { name: /^3-minute rush/ })).toContainText('Your best is 1')
})

test('survival ends with the third miss', async ({ page }) => {
  await open(page, '#/puzzles/survival')
  await page.getByRole('button', { name: 'Start' }).click()
  await solve(page)
  for (const left of [2, 1]) {
    await fail(page)
    await expect(page.getByLabel(`${left} of 3 lives left`)).toBeVisible()
  }
  await fail(page)
  await expect(page.getByTestId('race-result')).toContainText('1 solved')
  await expect(page.getByTestId('race-result')).toContainText('The 3 you missed come back tomorrow')
})

test('battle: the bot really solves puzzles', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: /^Battle a bot/ }).click()
  await page.getByRole('dialog').getByRole('button').last().click()
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByTestId('race-bot').getByLabel(/^[1-9]\d* solved/)).toBeVisible({ timeout: 25_000 })
  await solve(page)
  await expect(page.getByTestId('race-you').getByLabel('1 solved')).toBeVisible()
  // Sideways, both scores and the whole board still fit.
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 740, height: 360 })
  await expect(page.getByTestId('race-you')).toBeInViewport({ ratio: 1 })
  await expect(page.getByTestId('race-bot-side')).toBeInViewport({ ratio: 1 })
  await page.setViewportSize(size)
  await page.getByRole('button', { name: 'Give up' }).click()
  await expect(page.getByTestId('race-result')).toContainText('You gave up')
  await page.getByRole('button', { name: 'All puzzles' }).click()
  await expect(page.getByRole('button', { name: /^Battle a bot/ })).toContainText('0 won, 0 drawn, 1 lost')
})

test('a knight can be chosen even when pawns always become queens', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('enpissant:settings', JSON.stringify({ autoQueen: true })))
  await page.route('**/puzzles/index.json', (r) => r.fulfill({ json: { ...INDEX, total: 1, chunks: [{ file: 'x.txt', from: 1200, count: 1, themes: [1, 1] }] } }))
  await page.route(/puzzles\/x\.txt/, (r) => r.fulfill({ body: 'k|8/2P1k3/8/8/8/8/q7/7K b - -|e7d7 c7c8n|1200|0', contentType: 'text/plain' }))
  await page.goto('/#/puzzles/rated')
  await expect(pieceOn(page, 'd7')).toBeAttached()
  await expect(board(page)).toHaveAttribute('data-playable', 'true')
  await click(page, 'c7')
  await click(page, 'c8')
  await page.getByRole('button', { name: /knight/i }).click()
  await expect(page.getByTestId('trainer')).toContainText('Solved!')
})

test('says so when puzzles cannot be loaded, and recovers', async ({ page }) => {
  await page.route('**/puzzles/index.json', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }))
  await page.goto('/#/puzzles/rated')
  await expect(page.getByRole('alert')).toContainText('could not be loaded')
  await page.unroute('**/puzzles/index.json')
  await page.route('**/puzzles/index.json', (r) => r.fulfill({ json: INDEX }))
  await page.route(/puzzles\/x\.txt/, (r) => r.fulfill({ body: FILE, contentType: 'text/plain' }))
  await page.getByRole('button', { name: 'Try again' }).click()
  await solve(page)
  await expect(page.getByTestId('trainer')).toContainText('Solved!')
})
