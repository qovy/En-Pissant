import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { expect, play, start, test } from './helpers'

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64')
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#0a0"/></svg>')
const look = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('enpissant:style') ?? '{}').look)
const src = (page: Page, sq: string) => page.locator(`[data-testid="board"] [data-piece="${sq}"] img`).first().getAttribute('src')
const squares = (page: Page) => page.locator('.ep-squares').first().evaluate((e) => getComputedStyle(e).backgroundImage)
const pick = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

test('a ready-made style changes the whole app and stays', async ({ page }) => {
  await page.goto('/#/style')
  const before = [await src(page, 'e1'), await squares(page)]
  await pick(page, 'Throne room')
  expect(await src(page, 'e1')).not.toBe(before[0])
  expect(await squares(page)).not.toBe(before[1])
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  const now = [await src(page, 'e1'), await squares(page)]
  await page.goto('/#/')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await start(page)
  expect([await src(page, 'e1'), await squares(page)]).toEqual(now)
  await play(page, 'e2e4 d7d5 e4d5')
  await expect(page.locator('[data-piece="d5"][data-type="wp"]')).toBeVisible()
  await page.goto('/#/style')
  await pick(page, 'Start over')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(await src(page, 'e1')).toBe(before[0])
  await pick(page, 'Undo')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('pieces can be mixed by side and one by one', async ({ page }) => {
  await page.goto('/#/style/pieces')
  await page.getByText('Black', { exact: true }).click()
  await pick(page, 'Throne room')
  await page.getByText('One piece', { exact: true }).click()
  await pick(page, 'White knight')
  await pick(page, 'Pixel')
  expect(await look(page)).toMatchObject({ white: 'signature', black: 'throne', mix: { wn: 'pixel' } })
  expect(await src(page, 'b1')).not.toBe(await src(page, 'c6'))
  await pick(page, 'Stop mixing single pieces')
  expect((await look(page)).mix).toEqual({})
  await page.getByText('Own colour for White').click()
  const old = await src(page, 'e1')
  await page.getByLabel('Colour for White', { exact: true }).fill('#33cc66')
  expect(await src(page, 'e1')).not.toBe(old)
})

test('own pictures become pieces, and survive a restart', async ({ page }) => {
  await page.goto('/#/style/pieces')
  await pick(page, 'New set')
  await page.getByLabel('Name').fill('Cats')
  await page.getByLabel('Add many pictures at once').setInputFiles([
    { name: 'wK.svg', mimeType: 'image/svg+xml', buffer: SVG },
    { name: 'white-queen.png', mimeType: 'image/png', buffer: PNG },
  ])
  await expect(page.getByText('The 10 pieces without one')).toBeVisible()
  await page.getByLabel('Picture for the Black pawn').setInputFiles({ name: 'any.png', mimeType: 'image/png', buffer: PNG })
  await expect(page.getByText('The 9 pieces without one')).toBeVisible()
  await page.getByLabel('Picture for the Black king').setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('nope') })
  await expect(page.getByText('Could not open broken.png.')).toBeVisible()
  await pick(page, 'Play with these')
  expect(await src(page, 'e1')).toMatch(/^data:image\/(webp|png)/)
  const king = await src(page, 'e1')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Cats', exact: true })).toHaveAttribute('aria-pressed', 'true')
  expect(await src(page, 'e1')).toBe(king)

  // A file carries the pictures along, a code does not.
  await pick(page, 'Styles')
  await expect(page.getByText('do not fit in a code')).toBeVisible()
  const [file] = await Promise.all([page.waitForEvent('download'), pick(page, 'Save as file')])
  const saved = readFileSync(await file.path())
  await pick(page, 'Pieces')
  await pick(page, 'Delete Cats')
  await pick(page, 'Delete')
  await expect.poll(() => src(page, 'e1')).not.toBe(king)
  await pick(page, 'Styles')
  await page.getByLabel('Open a style file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: saved })
  await expect.poll(() => src(page, 'e1')).toBe(king)
})

test('the board editor saves a board of your own', async ({ page }) => {
  await page.goto('/#/style/board')
  await pick(page, 'Edit this board')
  await page.getByLabel('Name of the board').fill('Swamp')
  const old = await squares(page)
  await page.getByLabel('Dark squares', { exact: true }).fill('#226644')
  await page.getByLabel('Light squares', { exact: true }).fill('#226644')
  await expect(page.getByRole('status')).toBeVisible()
  await page.getByLabel('Light squares', { exact: true }).fill('#ddeecc')
  await pick(page, 'Match all other colours to these')
  await pick(page, 'Marble')
  expect(await squares(page)).not.toBe(old)
  await page.getByLabel('Picture for: Whole board').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: PNG })
  await expect.poll(() => squares(page)).toContain('data:image')
  await pick(page, 'Save')
  await expect(page.getByRole('button', { name: 'Swamp', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Swamp', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByText('On the frame').click()
  await expect(page.locator('.ep-rulers')).toHaveCount(1)
  await page.getByText('Every square').click()
  await expect(page.locator('.ep-coords span')).toHaveCount(64)
})

test('own theme colours and background', async ({ page }) => {
  await page.goto('/#/style/colours')
  await page.getByText('Light', { exact: true }).last().click()
  await page.getByLabel('Accent').fill('#0055cc')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByLabel('Name of your colours').fill('Harbour')
  await pick(page, 'Save')
  await expect(page.getByRole('button', { name: 'Harbour', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Upload a background').setInputFiles({ name: 'beach.png', mimeType: 'image/png', buffer: PNG })
  await expect(page.getByRole('button', { name: 'beach', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundImage)).toContain('data:image')
  await pick(page, 'Delete beach')
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundImage)).not.toContain('data:image')
})

test('styles can be saved without limit and shared by code', async ({ page }) => {
  await page.goto('/#/style')
  await pick(page, 'Night drive')
  for (const n of ['One', 'Two', 'Three']) {
    await page.getByLabel('Name for this style').fill(n)
    await pick(page, 'Save')
  }
  await expect(page.getByTestId('my-styles').locator('[aria-pressed]')).toHaveCount(3)
  const code = await page.getByTestId('code').inputValue()
  const wanted = await look(page)
  await pick(page, 'Start over')
  await page.getByLabel('Paste a code').fill('rubbish')
  await pick(page, 'Use it')
  await expect(page.getByText('That is not a style code')).toBeVisible()
  await page.getByLabel('Paste a code').fill(code)
  await pick(page, 'Use it')
  await expect(page.getByText('is on, and saved to your styles')).toBeVisible()
  expect(await look(page)).toEqual(wanted)
  await pick(page, 'Delete Two')
  await pick(page, 'Delete')
  await expect(page.getByTestId('my-styles').locator('[aria-pressed]')).toHaveCount(3)
  await pick(page, 'Surprise me')
})

/** How many points of the effects layer are painted. */
const painted = (page: Page) =>
  page.locator('.ep-effects').evaluate((c: HTMLCanvasElement) => (c.width ? c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.filter((v, i) => i % 4 === 3 && v > 0).length : 0))

test('effects play, and reduced motion stops them', async ({ page }) => {
  await page.goto('/#/style/effects')
  await expect(page.locator('.ep-effects')).toBeAttached()
  for (const capture of ['Sparks', 'Shatter', 'Splash']) {
    await pick(page, capture)
    await pick(page, 'Show a capture')
    await expect.poll(() => painted(page), { intervals: [30] }).toBeGreaterThan(0)
    await expect.poll(() => painted(page)).toBe(0)
  }
  await pick(page, 'King falls')
  await pick(page, 'Show a mate')
  await expect(page.locator('[data-fallen]')).toHaveAttribute('data-type', 'bk')
  await pick(page, 'Hop')
  await pick(page, 'Show a move')
  await expect(page.locator('[data-piece="f3"][data-go]')).toHaveCount(1)

  await page.goto('/#/settings')
  await page.getByText('Reduce motion').click()
  await page.goto('/#/style/effects')
  await expect(page.getByText('“Reduce motion” is on')).toBeVisible()
  await pick(page, 'Show a mate')
  await expect(page.locator('[data-piece="f7"][data-type="wq"]')).toBeVisible()
  await page.waitForTimeout(500)
  expect(await painted(page)).toBe(0)
  await expect(page.locator('[data-fallen]')).toHaveCount(0)
})

test('layout options', async ({ page }) => {
  await page.goto('/#/style/layout')
  const width = () => page.getByTestId('board').evaluate((e) => e.getBoundingClientRect().width)
  const full = await width()
  await page.getByLabel('Board size').fill('70')
  await expect.poll(width).toBeLessThan(full * 0.75)
  await page.getByText('Left', { exact: true }).click()
  if (page.viewportSize()!.width > 1000) {
    const board = (await page.getByTestId('board').boundingBox())!
    const tabs = (await page.getByRole('navigation', { name: 'Style' }).boundingBox())!
    expect(tabs.x).toBeLessThan(board.x)
  }
  await page.getByLabel('Text size').fill('125')
  for (const path of ['', '#/bots', '#/puzzles', '#/learn', '#/import', '#/settings', '#/style/styles', '#/style/board']) {
    await page.goto(`/${path}`)
    await expect(page.getByRole('heading').first()).toBeAttached()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0)
  }
})

test('damaged or hostile storage does not break the app', async ({ page }) => {
  await page.goto('/')
  for (const bad of ['"x"', '{"look":{"white":"constructor","board":{"light":"url(x)"},"theme":7,"back":"my-gone"},"presets":[{}],"sets":3}', '{bad']) {
    await page.evaluate((v) => localStorage.setItem('enpissant:style', v), bad)
    await page.goto('/#/style')
    await page.reload()
    await expect(page.getByRole('button', { name: 'Classic green', exact: true })).toBeVisible()
    expect(await src(page, 'e1')).toMatch(/^data:image/)
  }
})

test('inside claude.ai files are saved through the viewer', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { claude: unknown; got: unknown; ok: boolean }
    w.claude = { use: async () => (w.ok ? { save: async (f: unknown) => void (w.got = f) } : null) }
  })
  await page.goto('/#/style')
  await pick(page, 'Save as file')
  await expect(page.getByText('No file was saved')).toBeVisible()
  await page.evaluate(() => void ((window as unknown as { ok: boolean }).ok = true))
  await pick(page, 'Save as file')
  await expect.poll(() => page.evaluate(() => (window as unknown as { got?: { filename: string } }).got?.filename)).toBe('Classic green.enpissant.json')
})

test('a font is used everywhere and kept', async ({ page }) => {
  const heading = () => page.locator('h1').first().evaluate((h) => getComputedStyle(h).fontFamily)
  await page.goto('/#/style/layout')
  await page.getByRole('group', { name: 'Font' }).getByRole('button', { name: /^Storybook/ }).click()
  await expect.poll(heading).toContain('Fraunces')
  await page.goto('/#/puzzles')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Puzzles', exact: true })).toBeVisible()
  expect(await heading()).toContain('Fraunces')
  expect(await page.evaluate(() => document.fonts.load("700 20px 'Fraunces Variable'").then((f) => f.length))).toBeGreaterThan(0)
})
