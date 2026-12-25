import { expect, test as base, type Page } from '@playwright/test'

/** Fails any test during which the page logs an error or crashes. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') problems.push(m.text())
    })
    await use(page)
    expect(problems, 'console errors').toEqual([])
  },
})
export { expect }

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

export const board = (page: Page) => page.getByTestId('board')
export const placement = async (page: Page) => (await board(page).getAttribute('data-fen'))!.split(' ')[0]
export const pieceOn = (page: Page, sq: string) => page.locator(`[data-piece="${sq}"]`)

export async function centre(page: Page, sq: string): Promise<[number, number]> {
  const el = board(page)
  const r = (await el.boundingBox())!
  const white = (await el.getAttribute('data-orientation')) === 'w'
  const x = sq.charCodeAt(0) - 97
  const y = 8 - Number(sq[1])
  return [r.x + ((white ? x : 7 - x) + 0.5) * (r.width / 8), r.y + ((white ? y : 7 - y) + 0.5) * (r.height / 8)]
}

export const click = async (page: Page, sq: string, opts = {}) => page.mouse.click(...(await centre(page, sq)), opts)

export async function drag(page: Page, from: string, to: string, button: 'left' | 'right' = 'left') {
  const [x1, y1] = await centre(page, from)
  const [x2, y2] = await centre(page, to)
  await page.mouse.move(x1, y1)
  await page.mouse.down({ button })
  await page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 3 })
  await page.mouse.move(x2, y2, { steps: 3 })
  await page.mouse.up({ button })
}

/** Plays moves such as "e2e4 e7e5" by clicking, waiting for each to land. */
export async function play(page: Page, moves: string) {
  for (const m of moves.split(' ')) {
    const before = await board(page).getAttribute('data-fen')
    await click(page, m.slice(0, 2))
    await click(page, m.slice(2, 4))
    await expect(board(page)).not.toHaveAttribute('data-fen', before!)
  }
}

interface Options {
  settings?: object
  fen?: string
  time?: string
  /** Plays a bot of the given rating with these pieces. */
  vs?: 'White' | 'Black'
  elo?: number
}

/** Opens the app and starts a game through the real screens. The board stays put unless asked otherwise. */
export async function start(page: Page, { settings = {}, fen, time = 'No clock', vs, elo = 1300 }: Options = {}) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('enpissant:settings')) localStorage.setItem('enpissant:settings', s)
  }, JSON.stringify({ autoFlip: false, ...settings }))
  if (fen) {
    await page.goto('/#/import')
    await page.getByLabel('PGN or FEN').fill(fen)
    await page.getByRole('button', { name: 'Open' }).click()
    await expect(page.getByText('Starting from your imported position')).toBeVisible()
  } else await page.goto('/#/play')
  if (vs) {
    await page.getByText('Any rating').click()
    await page.getByRole('slider', { name: 'Rating' }).fill(String(elo))
    await page.getByText(vs, { exact: true }).click()
  } else await page.getByText('Friend here').click()
  await page.getByRole('button', { name: time, exact: true }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.getByTestId('moves')).toBeVisible()
}
