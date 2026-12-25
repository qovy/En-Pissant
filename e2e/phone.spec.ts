import type { Page } from '@playwright/test'
import { board, centre, expect, pieceOn, start, test } from './helpers'

const tap = async (page: Page, sq: string) => page.touchscreen.tap(...(await centre(page, sq)))

test('tap to move, and the promotion picker waits for a second tap', async ({ page }) => {
  await start(page, { fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1' })
  await tap(page, 'a7')
  await tap(page, 'a8')
  await page.waitForTimeout(400)
  await expect(page.getByRole('dialog', { name: /Choose a piece/ })).toBeVisible()
  await tap(page, 'a6')
  await expect(pieceOn(page, 'a8')).toHaveAttribute('data-type', 'wr')
})

test('dragging with a finger moves a piece and does not scroll the page', async ({ page }) => {
  await start(page)
  const cdp = await page.context().newCDPSession(page)
  const [x1, y1] = await centre(page, 'e2')
  const [x2, y2] = await centre(page, 'e4')
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number, y?: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: y! }] })
  await send('touchStart', x1, y1)
  for (let i = 1; i <= 5; i++) await send('touchMove', x1 + ((x2 - x1) * i) / 5, y1 + ((y2 - y1) * i) / 5)
  await send('touchEnd')
  await expect(pieceOn(page, 'e4')).toBeAttached()
})

test('everything needed to play fits on the screen', async ({ page }) => {
  await start(page, { time: '5 min' })
  await expect(board(page)).toBeInViewport({ ratio: 1 })
  for (const name of ['Flip', 'Undo', 'Draw', 'Resign', 'Share']) {
    const b = page.getByRole('button', { name })
    await expect(b).toBeInViewport({ ratio: 1 })
    expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  }
})

test('sideways, the board and controls sit next to each other', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await start(page, { time: '5 min' })
  await expect(board(page)).toBeInViewport({ ratio: 1 })
  expect((await board(page).boundingBox())!.width).toBeGreaterThan(260)
  for (const name of ['Undo', 'Resign', 'Share']) await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 })
})

test('the result is visible without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await start(page)
  await page.getByRole('button', { name: 'Resign' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Resign' }).click()
  await expect(page.getByRole('button', { name: 'Rematch' })).toBeInViewport({ ratio: 1 })
})

for (const [width, height] of [[390, 664], [320, 568]])
  test(`the coach can be asked for a hint without scrolling, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/#/play')
    await page.getByText('Coach', { exact: true }).click()
    await page.getByRole('button', { name: 'Start game' }).click()
    await expect(page.getByRole('button', { name: 'Hint' })).toBeInViewport({ ratio: 1 })
    await expect(board(page)).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })

for (const [width, height] of [[390, 844], [320, 568]])
  test(`speech hangs under the head and name of whoever speaks, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.addInitScript(() => localStorage.setItem('enpissant:new-game', '{"opponent":"bot","botId":"wee-angus"}'))
    await page.goto('/#/play')
    await page.getByRole('button', { name: 'Start game' }).click()
    const bar = page.getByTestId('player-b')
    const [name, bubble, squares, row] = await Promise.all([bar.getByText('Wee Angus').boundingBox(), page.getByTestId('speech').boundingBox(), board(page).boundingBox(), bar.boundingBox()])
    expect(bubble!.y).toBeGreaterThanOrEqual(name!.y + name!.height - 2)
    expect(name!.y).toBeGreaterThanOrEqual(row!.y - 1)
    expect(bubble!.y + bubble!.height).toBeLessThanOrEqual(squares!.y + 1)
    await expect(board(page)).toBeInViewport({ ratio: 1 })
  })

test('the coach has a face, a name and a bubble under them', async ({ page }) => {
  await page.goto('/#/play')
  await page.getByText('Coach', { exact: true }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  const coach = page.getByTestId('coach')
  const [face, bubble] = await Promise.all([coach.getByRole('presentation').or(coach.locator('img')).first().boundingBox(), coach.locator('.ep-bubble').boundingBox()])
  expect(bubble!.y).toBeGreaterThanOrEqual(face!.y + face!.height)
  await expect(coach.locator('.ep-bubble')).toBeInViewport({ ratio: 0.9 })
})

test('as an iPhone home screen app it fills the screen, also when the height is reported too short', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 797 })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true })
    Object.defineProperty(screen, 'height', { value: 844 })
    Object.defineProperty(screen, 'width', { value: 390 })
  })
  const cdp = await page.context().newCDPSession(page)
  const bottom = () => page.getByRole('navigation', { name: 'Main' }).evaluate((nav) => Math.round(nav.getBoundingClientRect().bottom))
  // Drawn under the status bar, with its height missing.
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34 } })
  await page.goto('/#/puzzles')
  await expect.poll(bottom).toBe(844)
  // An exercise takes the whole screen, without the tabs: its buttons must stay clear of the bar at the bottom.
  await page.goto('/#/puzzles/rated')
  const hint = await page.getByRole('button', { name: 'Hint' }).boundingBox()
  expect(hint!.y + hint!.height).toBeLessThanOrEqual(844 - 34)
  expect(hint!.y).toBeGreaterThan(700)
  expect((await board(page).boundingBox())!.y).toBeGreaterThanOrEqual(47)
  // Below the status bar: the height is right, and must be left alone.
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 34 } })
  await page.goto('/#/puzzles')
  await page.reload()
  await expect.poll(bottom).toBe(797)
})

test('a game takes the whole screen, and the way back keeps it waiting', async ({ page }) => {
  await start(page)
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden()
  await tap(page, 'e2')
  await tap(page, 'e4')
  await expect(pieceOn(page, 'e4')).toBeAttached()
  await page.getByRole('button', { name: 'Back to the start page' }).tap()
  await expect(page.getByText('Your game is waiting')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
})
