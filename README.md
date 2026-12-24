# En Pissant

A chess web app: free, no account needed, works offline once loaded, and installable on phones and computers.

Phase 1 of 8 is done: the board and a full game of chess, for two players on one device or against Stockfish.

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
| `npm run build` | Makes the finished website in `dist/` |
| `npm run build:single` | Makes one file, `dist-single/index.html`, that opens with a double-click |
| `npm run test:e2e` | Tests the built app in a real browser. Run both builds first, and `npx playwright install chromium` once |

`dist/` is plain files. Any static web host can serve it, with no server setup. Installing and offline play need HTTPS.

## Where things are

| Folder | Contents |
| --- | --- |
| `src/core` | Rules, clocks, premoves, PGN and FEN. No screen code |
| `src/engine` | Stockfish in a background worker, and the computer player |
| `src/board` | The board, pieces, arrows and promotion picker |
| `src/game` | The game screen, and the session that keeps a game running |
| `src/pages` | New game, import, replay, settings, credits |
| `tests`, `e2e` | Automated tests |

## Licences

The computer opponent is Stockfish 19 through Stockfish.js 19.0.2, under the GPL version 3. It runs unchanged as a separate
program in its own worker. Its licence is in `public/engine/COPYING.txt` and its source is at
https://github.com/nmrugg/stockfish.js/tree/v19.0.2. Everything else is listed on the app's Credits page.
