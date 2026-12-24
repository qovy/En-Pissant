# En Pissant

A chess web app: free, no account needed, works offline once loaded, and installable on phones and computers.

Phases 1 to 3 of 8 are done: a full game of chess for two players on one device, 28 bots with their own characters, a
rating slider from 200 to 3200, a bot creator, and four coaches that teach while you play.

## Run it on your computer

1. Install [Node.js](https://nodejs.org) version 22 or newer.
2. Open a terminal in this folder and run:

```
npm install
npm run dev
```

3. Open the address it prints, usually http://localhost:5173.

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Rule, clock, PGN and FEN tests |
| `npm run test:strength` | Makes bots play each other to check their ratings. Takes a few minutes and uses the whole processor |
| `npm run build` | Makes the finished website in `dist/` |
| `npm run build:single` | Makes one file, `dist-single/index.html`, that opens with a double-click |
| `npm run test:e2e` | Tests the built app in a real browser. Run both builds first, and `npx playwright install chromium` once |

`dist/` is plain files. Any static web host can serve it, with no server setup. Installing and offline play need HTTPS.

## Where things are

| Folder | Contents |
| --- | --- |
| `src/core` | Rules, clocks, premoves, PGN and FEN. No screen code |
| `src/engine` | Stockfish in a background worker, and the computer player |
| `src/bots` | The bots: how they choose moves, styles, openings, timing, chat, portraits and the bot creator |
| `src/coach` | The coach: what it notices, how it judges moves, warnings, hints and the four personalities |
| `src/board` | The board, pieces, arrows and promotion picker |
| `src/game` | The game screen, and the session that keeps a game running |
| `src/pages` | New game, import, replay, settings, credits |
| `tests`, `e2e` | Automated tests |

## How bots play

- **200 to 1300:** Stockfish scores every legal move at depths 1 to 6. The bot only sees as deep as its rating allows, sometimes
  overlooks a reply, and misjudges by an amount that shrinks with rating. It then plays what looks best to it. `src/bots/brain.ts`
- **1320 to 3190:** Stockfish's own strength limiter, `UCI_LimitStrength` and `UCI_Elo`.
- **3200:** Stockfish with no limit.

Ratings are consistent between bots. They have not been measured against people.

## How the coach stays honest

Every explanation starts from Stockfish's own line at full strength. `src/coach/reasons.ts` then plays that line out and
only states what it can show on the board: what is captured once everything that can be taken back is counted, what is
attacked, protected, pinned or in check. When nothing simple can be shown, the coach says so. `tests/strength/coach.test.ts`
plays lessons and checks each sentence with separate code and a deeper search.

## Licences

The computer opponent is Stockfish 19 through Stockfish.js 19.0.2, under the GPL version 3. It runs unchanged as a separate
program in its own worker. Its licence is in `public/engine/COPYING.txt` and its source is at
https://github.com/nmrugg/stockfish.js/tree/v19.0.2. Everything else is listed on the app's Credits page.
