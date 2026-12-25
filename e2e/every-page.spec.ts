import { expect, test } from './helpers'

for (const width of [320, 768, undefined])
  test(`no page scrolls sideways (${width ?? 'default'} wide)`, async ({ page }) => {
    if (width) await page.setViewportSize({ width, height: 700 })
    for (const path of ['', '#/play', '#/you', '#/you/edit', '#/report', '#/mistakes', '#/analysis', '#/bots', '#/bot-editor', '#/puzzles', '#/puzzles/rated', '#/puzzles/survival', '#/learn', '#/learn/board', '#/learn/knight-fork', '#/learn/coordinates', '#/learn/courses', '#/learn/opening-italian', '#/learn/line-italian-1', '#/learn/repeat', '#/learn/explorer', '#/learn/drills', '#/learn/endgame-rook', '#/import', '#/replay', '#/review', '#/style', '#/style/pieces', '#/style/board', '#/style/colours', '#/style/effects', '#/style/layout', '#/settings', '#/credits']) {
      await page.goto(`/${path}`)
      await expect(page.getByRole('heading').first()).toBeAttached()
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(extra, path).toBeLessThanOrEqual(0)
    }
  })

test('settings are applied and remembered', async ({ page }) => {
  await page.goto('/#/settings')
  await page.getByText('Colourblind-safe board').click()
  await page.getByText('Show coordinates').click()
  await page.reload()
  await expect(page.getByRole('switch', { name: /Colourblind-safe/ })).toBeChecked()
  await page.getByRole('link', { name: 'Play', exact: true }).click()
  await expect(page.getByTestId('board')).toHaveAttribute('data-safe', 'true')
  await expect(page.locator('.ep-coords')).toHaveCount(0)
})
