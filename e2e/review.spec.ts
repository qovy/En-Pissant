import { board, click, expect, pieceOn, placement, play, start, test } from './helpers'
import type { Page } from '@playwright/test'

const done = (page: Page) => expect(page.getByTestId('accuracy-w')).not.toHaveText('–', { timeout: 60_000 })

async function importGame(page: Page, pgn: string) {
  await page.goto('/#/import')
  await page.getByLabel('PGN or FEN').fill(pgn)
  await page.getByRole('button', { name: 'Open' }).click()
  await page.getByRole('button', { name: 'Review this game' }).click()
}

test('a finished game can be reviewed, now and later', async ({ page }) => {
  await start(page)
  await play(page, 'f2f3 e7e5 g2g4 d8h4')
  await page.getByTestId('result').getByRole('button', { name: 'Review' }).click()
  await expect(page.getByTestId('summary')).toBeVisible()
  await expect(page.getByTestId('opening')).toContainText('Barnes Opening')
  await done(page)
  const accuracy = async (side: string) => Number(await page.getByTestId(`accuracy-${side}`).innerText())
  expect(await accuracy('b')).toBeGreaterThan(await accuracy('w'))
  await expect(page.getByRole('button', { name: /Retry White's/ })).toBeVisible()

  await page.getByRole('tab', { name: 'Move by move' }).click()
  await page.getByRole('button', { name: /^g4/ }).click()
  const comment = page.getByTestId('comment')
  await expect(comment).toContainText('2. g4 is a blunder')
  await expect(comment).toContainText('Black can answer Qh4#, checkmate.')
  await expect(page.locator('[data-badge="g4"]')).toHaveText('??')
  await expect(page.locator('[data-arrow="d8h4"]')).toBeAttached()
  await expect(page.getByTestId('eval')).toHaveAccessibleName('Evaluation -M1: Black has checkmate in 1')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('eval')).toHaveAccessibleName(/0-1/)
  await expect(comment).toContainText('It is checkmate.')

  // Phones have an arrow back in place of the tabs here.
  const games = async () => {
    const back = page.getByRole('button', { name: 'Back to Games' })
    await ((await back.isVisible()) ? back : page.getByRole('link', { name: 'Games' })).click()
  }
  // The game waits on the Games page, and opens again without another wait.
  await games()
  await page.reload()
  await page.getByTestId('your-games').getByRole('button', { name: /White vs Black Black won, 2 moves/ }).click()
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  await expect(page.getByTestId('accuracy-w')).not.toHaveText('–')
  await games()
  await page.getByRole('button', { name: /^Remove the game/ }).click()
  await expect(page.getByText('Games you finish are kept here')).toBeVisible()
})

test('engine lines, the graph and trying out moves', async ({ page }) => {
  await importGame(page, '1. e4 d5 2. Qg4 Bxg4 *')
  await done(page)
  await page.getByRole('tab', { name: 'Move by move' }).click()

  // The graph takes you to a move.
  const graph = page.getByTestId('graph')
  await graph.scrollIntoViewIfNeeded()
  const box = (await graph.boundingBox())!
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2)
  await expect(page.getByRole('button', { name: /^Qg4/ })).toHaveAttribute('aria-current', 'step')
  await expect(page.getByTestId('comment')).toContainText("Bxg4 wins White's queen.")
  await expect(graph.locator('[data-mark-grade="blunder"]')).toHaveCount(1)

  // The better move can be shown, and left again.
  await page.getByRole('button', { name: 'Show exd5 on the board' }).click()
  await expect(pieceOn(page, 'd5')).toHaveAttribute('data-type', 'wp')
  await expect(page.getByTestId('comment')).toContainText('Trying out 2. exd5')
  await page.getByRole('button', { name: 'Back to the game' }).click()

  // More lines, and pressing a move in one plays it on the board.
  const lines = page.getByTestId('lines')
  await page.getByRole('button', { name: 'More lines' }).click()
  await expect(lines.getByRole('listitem')).toHaveCount(3)
  await expect(lines.getByRole('listitem').nth(2).getByRole('button').first()).toBeVisible({ timeout: 15_000 })
  const before = await placement(page)
  await lines.getByRole('listitem').first().getByRole('button').nth(1).click()
  await expect(page.getByTestId('comment')).toContainText('Trying out')
  expect(await placement(page)).not.toBe(before)
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('comment')).not.toContainText('Trying out')
  expect(await placement(page)).toBe(before)

  // A move of your own, straight on the board.
  await board(page).scrollIntoViewIfNeeded()
  await click(page, 'a2')
  await click(page, 'a3')
  await expect(page.getByTestId('comment')).toContainText('Trying out 2. a3')
  await expect(lines.getByRole('listitem').first().getByRole('button').first()).toBeVisible({ timeout: 15_000 })

  await page.getByRole('button', { name: 'Arrows' }).click()
  await expect(page.locator('[data-arrow]')).toHaveCount(0)
})

test('retry your mistakes: wrong, hinted, right and shown', async ({ page }) => {
  // White hangs the queen, and later misses mate in one.
  await importGame(page, '1. e4 d5 2. Qg4 Nf6 3. Qg3 e5 4. Qxe5+ Be7 5. Qxc7 Qxc7 *')
  await done(page)
  await page.getByRole('button', { name: /Retry White's/ }).click()
  const retry = page.getByTestId('retry')
  await expect(retry).toContainText('In the game, 2. Qg4 was a blunder. Find a better move for White.')
  const total = Number(/1 of (\d+)/.exec(await retry.innerText())![1])
  expect(total).toBeGreaterThan(1)

  await click(page, 'd1')
  await click(page, 'g4')
  await expect(retry).toContainText('Qg4 is what was played in the game')
  await click(page, 'd1')
  await click(page, 'h5')
  await expect(retry).toContainText('Not Qh5.', { timeout: 15_000 })
  await click(page, 'e4')
  await click(page, 'd5')
  await expect(retry).toContainText('Yes! exd5 is the best move.', { timeout: 15_000 })
  await page.getByRole('button', { name: 'Next' }).click()

  await page.getByRole('button', { name: 'Hint' }).click()
  await expect(page.locator('.ep-mark-third')).toHaveCount(1)
  for (let n = 2; n <= total; n++) {
    await expect(retry).toContainText(`${n} of ${total}`)
    await page.getByRole('button', { name: 'Show me' }).click()
    await expect(retry).toContainText('Answer:')
    await page.getByRole('button', { name: n < total ? 'Next' : 'See how you did' }).click()
  }
  await expect(page.getByTestId('retry-result')).toHaveText(`You found 1 of ${total} without help.`)
  await page.getByRole('button', { name: /^Try the other/ }).click()
  await expect(retry).toContainText(`1 of ${total - 1}`)
  await page.getByRole('button', { name: 'Back to the review' }).click()
  await expect(page.getByTestId('summary')).toBeVisible()
})

test('the review fits every screen', async ({ page }) => {
  await importGame(page, '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *')
  await done(page)
  for (const [width, height] of [[320, 568], [844, 390], [768, 1024], [1366, 768]]) {
    await page.setViewportSize({ width, height })
    for (const tab of ['Report', 'Move by move']) {
      await page.getByRole('tab', { name: tab }).click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width} ${tab}`).toBeLessThanOrEqual(0)
      for (const part of ['board', 'graph']) {
        const r = (await page.getByTestId(part).boundingBox())!
        expect(r.x, `${width} ${part}`).toBeGreaterThanOrEqual(-1)
        expect(r.x + r.width, `${width} ${part}`).toBeLessThanOrEqual(width + 1)
      }
    }
  }
})
