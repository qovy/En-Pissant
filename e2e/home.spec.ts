import { expect, play, placement, test } from './helpers'
import { seed } from './seed'

test('a first visit leads straight to a game', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('home-daily').locator('[data-piece]').first()).toBeVisible()
  await expect(page.getByTestId('home-stats')).toHaveCount(0)
  await page.getByRole('button', { name: /^Play .*, 10 min$/ }).click()
  await expect(page.getByTestId('moves')).toBeVisible()
  await expect(page.getByTestId('clock-w')).toHaveText('10:00')
})

test('a game that is going on waits on the home page', async ({ page }) => {
  await page.goto('/#/play')
  await page.getByText('Friend here').click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await play(page, 'e2e4 e7e5')
  const was = await placement(page)
  await page.getByRole('link', { name: 'Home', exact: true }).click()
  await expect(page.getByText('Your game is waiting')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByTestId('moves')).toBeVisible()
  await expect.poll(() => placement(page)).toBe(was)
})

test('it shows how you are doing and opens the right pages', async ({ page }) => {
  await seed(page)
  await page.goto('/')
  await expect(page.getByTestId('home-stats')).toContainText('56')
  await page.getByRole('button', { name: /1 of your own mistakes/ }).click()
  await expect(page.getByRole('heading', { name: 'Your mistakes' })).toBeVisible()
  await page.goBack()
  await page.getByRole('button', { name: /Rival/ }).click()
  await expect(page).toHaveURL(/#\/review/)
  await page.goBack()
  await page.getByRole('button', { name: "Today's puzzle. Open it" }).click()
  await expect(page).toHaveURL(/#\/puzzles\/daily/)
})

test('every page of the menu opens, and the menu stays on screen', async ({ page }) => {
  await page.goto('/')
  const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link')
  for (const link of await links.all()) {
    if (!(await link.isVisible())) continue
    await link.click()
    await expect(page.locator('h1, h2').first()).toBeAttached()
    await expect(link).toBeInViewport({ ratio: 1 })
  }
})
