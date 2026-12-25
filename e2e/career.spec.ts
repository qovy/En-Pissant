import { Chess } from 'chess.js'
import type { Page } from '@playwright/test'
import { board, expect, play, test } from './helpers'

const BOT = { id: 'leaky-pete', name: 'Leaky Pete', elo: 600, style: 'balanced', openings: [], chattiness: 0, about: '', avatar: {} }

/** A game against a bot in which Qxf7 is mate. */
function nearlyWon() {
  const chess = new Chess()
  const startFen = chess.fen()
  const plies = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6'].map((u) => {
    const { color, from, to, piece, captured, san } = chess.move({ from: u.slice(0, 2), to: u.slice(2, 4) })
    return { color, from, to, piece, captured, san, fen: chess.fen(), clock: null }
  })
  const players = { w: { kind: 'human', name: 'You' }, b: { kind: 'computer', name: BOT.name, bot: BOT } }
  return { config: { id: 'nearly', players, timeControl: null, startFen, startedAt: 1 }, plies, clock: null, paused: false, offer: null, result: null }
}
const open = async (page: Page) => {
  await page.addInitScript((g) => {
    if (!localStorage.getItem('enpissant:game')) localStorage.setItem('enpissant:game', g)
  }, JSON.stringify(nearlyWon()))
  await page.goto('/#/play')
}

test('saying how well you play picks an opponent of your strength', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'I play a lot' }).click()
  // Then a look. It is put on straight away, so the page turns light here.
  await page.getByRole('button', { name: 'Clean paper' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Let’s play' }).click()
  await expect(page.getByTestId('welcome')).toHaveCount(0)
  await expect(page.getByTestId('home-play')).toContainText(/1[34]00/)
  await expect(page.getByTestId('home-stats')).toContainText('1400?')
  await page.reload()
  await expect(page.getByTestId('welcome')).toHaveCount(0)
})

test('a win moves your rating, earns stars and medals, and leads to the next bot', async ({ page }) => {
  await open(page)
  await play(page, 'h5f7')
  const result = page.getByTestId('result')
  await expect(result).toContainText('You won!')
  await expect(result).toContainText('By checkmate')
  await expect(result).toContainText('2 new stars')
  const to = Number(await page.getByTestId('new-rating').getAttribute('data-to'))
  expect(to).toBeGreaterThan(800)
  await expect(page.getByTestId('new-rating')).toHaveText(`${to}?`)
  await expect(page.locator('.ep-award')).toBeVisible()
  // The result is still there after a reload, and is not counted twice.
  await page.reload()
  await expect(page.getByTestId('new-rating')).toHaveText(`${to}?`)

  await page.goto('/#/bots')
  await expect(page.getByTestId('bots-progress')).toContainText('1 of 28 beaten')
  await page.getByRole('button', { name: /^Leaky Pete/ }).click()
  await expect(page.getByRole('dialog')).toContainText('1 won, 0 drawn, 0 lost')
  await page.goto('/#/you')
  await expect(page.getByTestId('your-rating')).toHaveText(`${to}?`)
  await expect(page.getByText('First blood')).toBeVisible()

  await page.goto('/#/play')
  await page.getByRole('button', { name: /^Next: / }).click()
  await expect(page.getByTestId('result')).toHaveCount(0)
  await expect(board(page)).toHaveAttribute('data-orientation', 'b')
})

test('taking a move back leaves the rating alone, and the game says so', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('This game no longer counts for your rating.')).toBeVisible()
  await play(page, 'f1c4')
  await expect(page.getByTestId('moves')).toBeVisible()
  await page.getByRole('button', { name: 'Resign' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Resign' }).click()
  await expect(page.getByTestId('result')).toContainText('You lost')
  await expect(page.getByTestId('result')).toContainText('because you took a move back')
  await expect(page.getByTestId('new-rating')).toHaveCount(0)
})

test('your name and face show on your profile, at home and beside the board', async ({ page }) => {
  await page.goto('/#/you/edit')
  await page.getByLabel('Name').fill('Ada')
  await page.getByRole('tab', { name: 'Hat' }).click()
  await page.getByRole('button', { name: 'Hat: Crown' }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Ada' })).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Ada' })).toBeVisible()
  await page.getByRole('button', { name: /^Play .*, 10 min$/ }).click()
  await expect(page.getByTestId('moves')).toBeVisible()
  await expect(page.getByText('Ada', { exact: true })).toBeVisible()
})

test('a finished lesson reaches a goal and starts a streak', async ({ page }) => {
  await page.addInitScript(() => {
    const d = new Date()
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    localStorage.setItem('enpissant:career', JSON.stringify({ level: 'rules', days: { [key]: { games: 0, wins: 0, puzzles: 1, learn: 1 } } }))
  })
  await page.goto('/')
  await expect(page.getByTestId('goals')).toContainText('1 day')
  await expect(page.getByTestId('goals')).toContainText('1 of 1')
})
