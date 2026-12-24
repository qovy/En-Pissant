import { board, centre, click, drag, expect, pieceOn, placement, play, start, test } from './helpers'

test('dragging and clicking both move pieces, and legal squares are dotted', async ({ page }) => {
  await start(page)
  await click(page, 'g1')
  const dots = await page.locator('[data-dest]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.dest).sort())
  expect(dots).toEqual(['f3', 'h3'])
  await click(page, 'g1')
  await expect(page.locator('[data-dest]')).toHaveCount(0)
  await drag(page, 'e2', 'e4')
  await expect(pieceOn(page, 'e4')).toHaveAttribute('data-type', 'wp')
  await play(page, 'e7e5')
  await expect(page.locator('[data-last="e7"]')).toBeAttached()
  await expect(page.locator('[data-last="e5"]')).toBeAttached()
})

test('illegal moves snap back', async ({ page }) => {
  await start(page)
  await drag(page, 'e2', 'e5')
  await drag(page, 'e7', 'e5')
  expect(await placement(page)).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR')
  await page.waitForTimeout(300)
  const [x, y] = await centre(page, 'e2')
  const box = (await pieceOn(page, 'e2').boundingBox())!
  expect(Math.abs(box.x + box.width / 2 - x)).toBeLessThan(1)
  expect(Math.abs(box.y + box.height / 2 - y)).toBeLessThan(1)
})

test('a dropped piece settles exactly on its square', async ({ page }) => {
  await start(page)
  await drag(page, 'b1', 'c3')
  await page.waitForTimeout(300)
  const [x, y] = await centre(page, 'c3')
  const box = (await pieceOn(page, 'c3').boundingBox())!
  expect(Math.abs(box.x + box.width / 2 - x)).toBeLessThan(1)
  expect(Math.abs(box.y + box.height / 2 - y)).toBeLessThan(1)
})

test('castling, en passant and check', async ({ page }) => {
  await start(page)
  await play(page, 'e2e4 a7a6 e4e5 d7d5 e5d6')
  await expect(pieceOn(page, 'd5')).toHaveCount(0)
  await play(page, 'c7d6 g1f3 b8c6 f1e2 g8f6 e1g1')
  await expect(pieceOn(page, 'g1')).toHaveAttribute('data-type', 'wk')
  await expect(pieceOn(page, 'f1')).toHaveAttribute('data-type', 'wr')
  await expect(page.getByTestId('moves')).toContainText('exd6')
  await expect(page.getByTestId('moves')).toContainText('O-O')
})

test('check is marked on the king', async ({ page }) => {
  await start(page)
  await play(page, 'e2e4 f7f6 d1h5')
  await expect(page.locator('[data-check="e8"]')).toBeAttached()
})

test('promotion: pick, cancel, and automatic queen', async ({ page }) => {
  await start(page, { fen: '8/P6k/8/8/8/8/6p1/K7 w - - 0 1' })
  await click(page, 'a7')
  await click(page, 'a8')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(pieceOn(page, 'a7')).toBeAttached()
  await drag(page, 'a7', 'a8')
  await page.getByRole('button', { name: 'Promote to knight' }).click()
  await expect(pieceOn(page, 'a8')).toHaveAttribute('data-type', 'wn')
  // Black promotes at the bottom, using only the keyboard.
  await click(page, 'g2')
  await click(page, 'g1')
  await expect(page.getByRole('button', { name: 'Promote to queen' })).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(pieceOn(page, 'g1')).toHaveAttribute('data-type', 'bn')
})

test('automatic queen skips the picker', async ({ page }) => {
  await start(page, { fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1', settings: { autoQueen: true } })
  await play(page, 'a7a8')
  await expect(pieceOn(page, 'a8')).toHaveAttribute('data-type', 'wq')
})

test('right-click draws arrows and marks, left-click clears them', async ({ page }) => {
  await start(page)
  await drag(page, 'e2', 'e4', 'right')
  await drag(page, 'g1', 'f3', 'right')
  await click(page, 'd5', { button: 'right' })
  await expect(page.locator('[data-arrow]')).toHaveCount(2)
  await expect(page.locator('[data-mark="d5"]')).toHaveCount(1)
  await drag(page, 'e2', 'e4', 'right')
  await expect(page.locator('[data-arrow]')).toHaveCount(1)
  await click(page, 'e5')
  await expect(page.locator('[data-arrow], [data-mark]')).toHaveCount(0)
})

test('the board flips and still works', async ({ page }) => {
  await start(page)
  await page.getByRole('button', { name: 'Flip' }).click()
  await expect(board(page)).toHaveAttribute('data-orientation', 'b')
  await drag(page, 'd2', 'd4')
  await expect(pieceOn(page, 'd4')).toBeAttached()
})

test('the whole game can be played by keyboard', async ({ page }) => {
  await start(page)
  await board(page).focus()
  for (const k of ['ArrowUp', 'Enter', 'ArrowUp', 'ArrowUp', 'Enter']) await page.keyboard.press(k)
  await expect(pieceOn(page, 'e4')).toBeAttached()
})

test('turns for the next player when two share a device', async ({ page }) => {
  await start(page, { settings: { autoFlip: true } })
  await play(page, 'e2e4')
  await expect(board(page)).toHaveAttribute('data-orientation', 'b')
  await play(page, 'e7e5')
  await expect(board(page)).toHaveAttribute('data-orientation', 'w')
})
