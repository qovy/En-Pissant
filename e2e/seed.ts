import type { Page } from '@playwright/test'

const pgn = (white: string, black: string, result: string, moves: string) =>
  `[Event "Rated"]\n[Date "2026.05.01"]\n[White "${white}"]\n[Black "${black}"]\n[Result "${result}"]\n\n${moves} ${result}`

/** You lose in four moves by missing the threat of mate, and once win a queen that way. */
export const LOST = pgn('Rival', 'You', '1-0', '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#')
export const WON = pgn('You', 'Other', '1-0', '1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5#')

/** Two finished games of your own. One is checked already, with one mistake. */
export async function seed(page: Page) {
  await page.addInitScript(
    ([lost, won]) => {
      if (localStorage.getItem('enpissant:games')) return
      const now = Date.now()
      localStorage.setItem('enpissant:games', JSON.stringify([
        { id: 'a', pgn: lost, white: 'Rival', black: 'You', result: '1-0', you: 'b', moves: 4, endedAt: now - 1000 },
        { id: 'b', pgn: won, white: 'You', black: 'Other', result: '1-0', you: 'w', moves: 7, endedAt: now - 9e7 },
      ]))
      localStorage.setItem('enpissant:digests', JSON.stringify({
        a: {
          eco: 'C23', opening: "Bishop's Opening", accuracy: 55.5, theirs: 99, phases: [[165, 11], [0, 0], [0, 0]],
          mistakes: [{ at: 5, kind: 'allowed-mate', loss: 50, before: [40, [[40, 'g7g6 h5f3'], [20, 'd8e7 b1c3']]], step: 0, due: 0 }],
        },
      }))
    },
    [LOST, WON],
  )
}
