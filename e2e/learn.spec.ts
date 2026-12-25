import type { Page } from '@playwright/test'
import { Chess } from 'chess.js'
import { LINES } from '../src/learn/courses'
import { LESSONS } from '../src/learn/lessons'
import { fewest } from '../src/learn/run'
import type { Step } from '../src/learn/types'
import { board, click, expect, placement, play, test } from './helpers'

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('enpissant:learn') ?? '{}'))
const go = async (page: Page, what: string) => {
  await page.goto(`/#/learn/${what}`)
  await page.reload()
}

async function tapMove(page: Page, from: string, to: string, promotion?: string) {
  await expect(board(page)).toHaveAttribute('data-playable', 'true')
  await click(page, from)
  await click(page, to)
  if (promotion) await page.getByRole('button', { name: new RegExp({ q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[promotion]!, 'i') }).click()
}

/** Does one step the way a person would, with the right answers from the lesson itself. */
async function doStep(page: Page, step: Step) {
  if (step.kind === 'ask') await page.getByRole('button', { name: step.options[step.answer], exact: true }).click()
  if (step.kind === 'tap') for (const sq of step.squares) await click(page, sq)
  if (step.kind === 'collect') for (const m of fewest(step.fen, step.drops)!) await tapMove(page, m.from, m.to, m.promotion)
  if (step.kind === 'find') {
    const chess = new Chess(step.fen, { skipValidation: true })
    for (const [i, san] of step.line.entries()) {
      const m = chess.move(san)
      if (i % 2 === (step.lead ? 1 : 0)) await tapMove(page, m.from, m.to, m.promotion)
      await expect.poll(() => placement(page)).toBe(chess.fen().split(' ')[0])
    }
  }
}

// Every lesson is played from start to finish in the browser, in parts so they can run side by side.
const PARTS = 6
for (let part = 0; part < PARTS; part++)
  test(`every lesson can be finished without a mistake (part ${part + 1})`, async ({ page }, info) => {
    test.skip(info.project.name === 'phone', 'The same lessons as on a computer')
    test.setTimeout(240_000)
    const lessons = LESSONS.filter((_, i) => i % PARTS === part)
    for (const l of lessons)
      await test.step(l.id, async () => {
        await page.goto(`/#/learn/${l.id}`)
        for (const [i, step] of l.steps.entries()) {
          await expect(page.locator('#page')).toContainText(`${i + 1} of ${l.steps.length}`)
          await doStep(page, step)
          await page.getByRole('button', { name: i + 1 === l.steps.length ? 'Finish' : 'Next', exact: true }).click()
        }
        await expect(page.getByTestId('finished')).toContainText('without a single mistake')
      })
    const { lessons: marks } = await saved(page)
    expect(marks).toEqual(Object.fromEntries(lessons.map((l) => [l.id, 'perfect'])))
  })

test('one lesson with every kind of help and mistake', async ({ page }) => {
  const at = (kind: string) => LESSONS.flatMap((l) => l.steps.map((s, i) => ({ l, s, i }))).find((x) => x.s.kind === kind)!
  for (const kind of ['find', 'collect', 'tap', 'ask']) {
    const { l, i } = at(kind)
    await go(page, l.id)
    for (const s of l.steps.slice(0, i)) {
      await doStep(page, s)
      await page.getByRole('button', { name: 'Next', exact: true }).click()
    }
    const s = l.steps[i]
    const say = page.getByTestId('feedback')
    if (s.kind === 'find' || s.kind === 'collect') {
      await page.getByRole('button', { name: 'Hint' }).click()
      await expect(say).not.toBeEmpty()
      await page.getByRole('button', { name: 'Show the move' }).click()
      await expect(say).toHaveText('Play the move shown by the arrow.')
      await expect(board(page)).toHaveAttribute('data-hint', /./)
    }
    if (s.kind === 'find') {
      await page.getByRole('button', { name: 'Show me' }).click()
      await expect(page.getByRole('button', { name: /^(Next|Finish)$/ })).toBeVisible({ timeout: 15_000 })
      continue
    }
    if (s.kind === 'tap') {
      const miss = ['a1', 'b2', 'c3', 'd4', 'e5'].find((q) => !s.squares.includes(q as never))!
      await click(page, miss)
      await expect(say).toHaveText(`Not ${miss}.`)
      await expect(say).not.toHaveText(`Not ${miss}.`)
    }
    if (s.kind === 'ask') await page.getByRole('button', { name: s.options[s.answer ? 0 : 1], exact: true }).click()
    await doStep(page, s)
    await expect(page.getByRole('button', { name: /^(Next|Finish)$/ })).toBeVisible()
  }
})

test('the hub leads to the next lesson and remembers what is done', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Skip' }).click()
  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await page.getByRole('button', { name: /^Start here/ }).click()
  await expect(page.locator('#page')).toContainText(LESSONS[0].title)
  await page.evaluate((id) => localStorage.setItem('enpissant:learn', JSON.stringify({ lessons: { [id]: 'done' } })), LESSONS[0].id)
  await go(page, '')
  await expect(page.getByText(`1 of ${LESSONS.length} lessons done.`)).toBeVisible()
  await page.getByRole('button', { name: /^Continue/ }).click()
  await expect(page.locator('#page')).toContainText(LESSONS[1].title)
  // Any lesson can be opened, also far ahead.
  await go(page, '')
  await page.getByTestId('section-advanced').locator('summary').click()
  await page.getByTestId('section-advanced').getByRole('button').last().click()
  await expect(page.locator('#page')).toContainText(LESSONS.at(-1)!.title)
})

const ITALIAN = LINES.find((l) => l.id === 'italian-1')!
/** Plays our side of a line, waiting for the other side's answers. */
async function playLine(page: Page, line = ITALIAN, from = 0) {
  const chess = new Chess()
  for (const [i, { san }] of line.plies.entries()) {
    const m = chess.move(san)
    if (i < from) continue
    if (m.color === line.side) await tapMove(page, m.from, m.to)
    await expect.poll(() => placement(page)).toBe(chess.fen().split(' ')[0])
  }
}

test('opening trainer: shown first, then from memory, then again another day', async ({ page }) => {
  await go(page, 'courses')
  await page.getByRole('button', { name: /^Italian Game/ }).click()
  await page.getByRole('button', { name: /^Learn: / }).click()
  await expect(page.getByTestId('say')).toContainText('Play e4.')
  await playLine(page)
  await page.getByRole('button', { name: 'From memory' }).click()
  await expect(page.getByTestId('say')).toHaveText('Your move. What comes next?')
  await playLine(page)
  await expect(page.getByTestId('say')).toContainText('By heart, without a mistake!')
  expect((await saved(page)).lines['italian-1'].step).toBeGreaterThanOrEqual(0)

  // A few weeks later it is due.
  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('enpissant:learn')!)
    p.lines['italian-1'].due = Date.now() - 1000
    localStorage.setItem('enpissant:learn', JSON.stringify(p))
  })
  await go(page, '')
  await page.getByRole('button', { name: /^Opening trainer/ }).click()
  await page.getByRole('button', { name: /^Repeat/ }).click()
  await expect(page.locator('#page')).toContainText('1 of 1')
  await tapMove(page, 'a2', 'a3')
  await expect(page.getByTestId('say')).toHaveText('That is not the move of this line.')
  await expect(board(page)).toHaveAttribute('data-playable', 'true')
  await tapMove(page, 'a2', 'a3')
  await expect(page.getByTestId('say')).toContainText('not the move')
  await playLine(page)
  await expect(page.getByTestId('say')).toContainText('One slip.')
  await page.getByRole('button', { name: 'Next line' }).click()
  await expect(page.getByText('That was the last one. Well done!')).toBeVisible()
})

test('a good move from a sister line is no mistake', async ({ page }) => {
  const line = LINES.find((l) => l.id === 'spanish-1')!
  await go(page, 'line-spanish-1')
  await page.getByRole('button', { name: 'I know this one. Test me' }).click()
  await playLine(page, { ...line, plies: line.plies.slice(0, 6) })
  await tapMove(page, 'b5', 'c6')
  await expect(page.getByTestId('say')).toContainText('belongs to another line')
  await playLine(page, line, 6)
  await expect(page.getByTestId('say')).toContainText('without a mistake')
})

test('explorer: numbers, names, stepping, and saving a line of your own', async ({ page }) => {
  await go(page, 'explorer')
  const played = page.getByTestId('played').getByRole('button')
  await expect(played.first()).toContainText('e4')
  await expect(played.first()).toContainText('124,049')
  await played.first().click()
  await played.filter({ hasText: 'c5' }).first().click()
  await expect(page.getByTestId('opening')).toHaveText('Sicilian Defence')
  await play(page, 'g1f3')
  await expect(page.getByTestId('explorer')).toContainText('1. e4 c5 2. Nf3')
  await expect(page.getByText(/Stockfish likes/)).toBeVisible({ timeout: 15_000 })
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('explorer')).not.toContainText('2. Nf3')
  await page.getByRole('button', { name: 'Forward one move' }).click()
  await page.reload()
  await expect(page.getByTestId('explorer')).toContainText('1. e4 c5 2. Nf3')

  await page.getByRole('button', { name: 'Practise this' }).click()
  await page.getByLabel('Name').fill('My Sicilian')
  await page.getByRole('button', { name: 'Save and practise' }).click()
  await expect(page.locator('#page')).toContainText('My Sicilian')
  await playLine(page, { id: '', title: '', side: 'w', plies: ['e4', 'c5', 'Nf3'].map((san) => ({ san })) })
  await expect(page.getByTestId('say')).toContainText('Now play it on your own.')
  await go(page, 'courses')
  await page.getByRole('button', { name: 'Delete My Sicilian' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByText('My Sicilian')).toHaveCount(0)

  await go(page, 'explorer')
  await page.getByRole('button', { name: 'Play from here' }).click()
  await expect(page.getByText('Starting from your imported position')).toBeVisible()
})

test('endgame practice: a slip is caught, taken back, and the goal is reached', async ({ page }) => {
  await go(page, 'drills')
  await page.getByRole('button', { name: /^King and pawn/ }).click()
  await expect(page.getByTestId('status')).toHaveText('Win this.')
  // Starting over while the engine thinks must not leave anything stuck.
  await page.getByRole('button', { name: 'Best move' }).click()
  await expect(page.getByTestId('status')).toHaveText('Play the move shown by the arrow.', { timeout: 15_000 })

  await go(page, 'endgame-queen')
  // Straight to the king: the queen is lost.
  await play(page, 'd1d4')
  await expect(page.getByTestId('status')).toHaveText('That lets the win slip away.', { timeout: 15_000 })
  await page.getByRole('button', { name: 'Take back' }).click()
  await expect(page.getByTestId('status')).toHaveText('Win this.')
  await play(page, 'd1d3')
  await page.getByRole('button', { name: 'Start over' }).click()
  await expect(board(page)).toHaveAttribute('data-playable', 'true')
  await play(page, 'd1d3')
  await expect(page.getByTestId('status')).toHaveText('Win this.', { timeout: 15_000 })
  await expect(board(page)).toHaveAttribute('data-playable', 'true', { timeout: 15_000 })
})

test('endgame practice: mating with two rooks counts', async ({ page }) => {
  test.setTimeout(120_000)
  await go(page, 'endgame-two-rooks')
  const status = page.getByTestId('status')
  // Always the engine's own suggestion, until it is mate.
  for (let i = 0; i < 25; i++) {
    await expect(board(page)).toHaveAttribute('data-playable', 'true', { timeout: 15_000 })
    const fen = (await board(page).getAttribute('data-fen'))!
    const mate = new Chess(fen).moves({ verbose: true }).find((m) => new Chess(m.after).isCheckmate())
    if (mate) {
      await play(page, mate.from + mate.to)
      break
    }
    await page.getByRole('button', { name: 'Best move' }).click()
    await expect(status).toHaveText('Play the move shown by the arrow.', { timeout: 15_000 })
    const arrow = await board(page).getAttribute('data-hint')
    await play(page, arrow!)
    await expect(status).toHaveText('Win this.', { timeout: 15_000 })
  }
  await expect(status).toHaveText('Checkmate. Well done!')
  expect((await saved(page)).endgames['two-rooks']).toBe('done')
})

test('coordinates: find, name with buttons and keys, and a best score', async ({ page }) => {
  await page.clock.install()
  await go(page, 'coordinates')
  await page.getByRole('button', { name: 'Start' }).click()
  const ask = page.getByTestId('ask')
  const score = page.getByTestId('score')
  for (let i = 0; i < 3; i++) {
    await click(page, (await ask.getAttribute('data-square'))!)
    await expect(score).toHaveText(String(i + 1))
  }
  const sq = (await ask.getAttribute('data-square'))!
  const other = sq === 'a1' ? 'b1' : 'a1'
  await click(page, other)
  await expect(page.getByText(`That was ${other.toUpperCase()}.`)).toBeVisible()
  await page.clock.runFor(31_000)
  await expect(page.getByTestId('final')).toHaveText('3')
  await expect(page.getByText('A new best!')).toBeVisible()
  await expect(page.getByText(`Worth another look: ${sq.toUpperCase()}.`)).toBeVisible()

  await page.getByText('Name the square').click()
  await page.getByText('Black', { exact: true }).click()
  await page.getByRole('button', { name: 'Again' }).click()
  const first = (await ask.getAttribute('data-square'))!
  await page.getByRole('button', { name: first[0].toUpperCase(), exact: true }).click()
  await page.getByRole('button', { name: first[1], exact: true }).click()
  await expect(score).toHaveText('1')
  await page.keyboard.type((await ask.getAttribute('data-square'))!)
  await expect(score).toHaveText('2')
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByTestId('final')).toHaveText('2')
})

test('a complete beginner goes from the welcome straight into the first lesson', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'I have never played' }).click()
  await page.getByRole('button', { name: 'Start the first lesson' }).click()
  await expect(page).toHaveURL(/#\/learn\/board/)
  await expect(page.getByTestId('lesson')).toBeVisible()
})
