# En Pissant

A chess web app: free, no account needed, works offline once loaded, and installable on phones and computers.

This is the whole app as planned, without the online part: a full game of chess for two players on one device, 28 bots with their own characters, a
rating slider from 200 to 3200, a bot creator, four coaches that teach while you play,
free and unlimited game reviews, 60,000 puzzles with ratings, themes, rushes, survival and battles against bots, your own rating, stars for every bot, daily goals and medals, a report on
your own play with training made from your own mistakes, an analysis board, import of your whole history from other sites, and a
learning path of 85 interactive lessons with trainers for openings, endgames and coordinates. Endgames of seven pieces or
fewer show their exact result from the Lichess tablebase, in the analysis board and in every review. Everything about
its looks can be changed for free: 51 piece sets, 62 boards, 19 colour themes, 9 fonts, effects, sounds and layout, plus boards,
colours and pieces of your own. Playing other people over the internet, accounts and variants are not included.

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

The first visit downloads the app itself. Every other page (puzzles, review, learn, analysis, style, you and the rest)
is sent for only when it is opened, with a small spinner in its place, so the first screen comes up sooner.

`dist/` is plain files. Any static web host can serve it, with no server setup. Installing and offline play need HTTPS.

## Where things are

| Folder | Contents |
| --- | --- |
| `src/core` | Rules, clocks, premoves, PGN and FEN. No screen code |
| `src/engine` | Stockfish in a background worker, and the computer player |
| `src/bots` | The bots: how they choose moves, styles, openings, timing, chat, portraits and the bot creator |
| `src/coach` | The coach: what it notices, how it judges moves, warnings, hints and the four personalities |
| `src/review` | Game reviews: labels, accuracy, comments, opening names, the graph, "Retry your mistakes" and the tablebase panel |
| `src/career` | Your rating, stars, daily goals, the week at a glance, medals and your profile |
| `src/report` | Your report, spaced practice of your own mistakes, and bringing in a whole file of games |
| `src/analysis` | The analysis board, setting up positions and asking the tablebase |
| `src/puzzles` | Puzzles: choosing, solving, ratings, second chances, rushes, survival and battles |
| `src/learn` | The lessons, the opening trainer and explorer, endgame practice and the coordinate trainer |
| `src/board` | The board, pieces, arrows and promotion picker |
| `src/look` | Everything drawn by code: piece sets, boards, textures, themes and effects, and how a style is saved and shared |
| `src/style` | The Style page |
| `src/game` | The game screen, and the session that keeps a game running |
| `src/pages` | Home, new game, games and import, replay, settings, backup, credits |
| `public/puzzles` | The puzzles, in files of about 500 that the app fetches when it needs them |
| `data`, `scripts` | The list of opening names, and the scripts that make the opening, explorer and puzzle files |
| `tests`, `e2e` | Automated tests |

## How styles work

A style is one small object, `Look` in `src/look/look.ts`: which pieces, board, colours, effects, sounds and layout.
Pieces are drawn by combining a family of shapes (`shapes.ts`) with a way of painting them (`render.ts`); a new set is one
line in `sets.ts`, and a new board one line in `boards.ts`. A share code is the same object as text. Codes and files from
other people go through `readLook`, which only lets known names, plain colours and numbers in a sensible range through.
Uploaded pictures are redrawn as plain images and stay in the browser's own database (IndexedDB).

## How your rating works

Finished games against bots move a Glicko-2 rating (`src/career/career.ts`). Games with a coach, from a position of your own, or in
which you took a move back are left out. A bot gives one star for a win, one for a win without taking anything back, and one for
doing that with both colours. Medals are a list in `src/career/medals.ts`: each says what it counts and how much it needs.

## How the portraits work

Bots and coaches are people drawn by code from parts: `src/bots/portrait.ts` has the parts and the light, and one line in
`src/bots/cast.ts` says what somebody looks like. The bot creator offers the same parts.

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

## How a review works

Stockfish looks at every position at full strength, then takes a second look, four times as long, wherever a move seems
bad or brilliant. Searches are limited by work done and not by time, so the same game gets the same verdict on any device
that is not extremely slow. `src/review/review.ts`

- **Labels** depend on the winning chances a move gives away: 5 points is an inaccuracy, 10 a mistake, 15 a blunder. A
  brilliant move gives up real material and still works, when nothing simpler was winning just as easily. `src/review/grade.ts`
- **Accuracy** uses the method Lichess publishes. Numbers from other sites can differ.
- **Openings** are found by position, so another move order gives the same name.
- The last 100 finished games and the last 15 reviews are kept in the browser. Nothing is uploaded.

`tests/strength/review.test.ts` reviews real bot games and checks the labels against a much deeper search.

## How the tablebase works

When a position has seven pieces or fewer, the analysis board and the review ask the free Lichess tablebase
(`https://tablebase.lichess.ovh`) for its exact result. The answer is shown in a panel under the moves: who wins or that
it is a draw, how many moves a mate is away when that is known, and the best few moves. Pressing one of those moves plays
it on the board. `src/analysis/tablebase.ts` does the asking and the reading; `src/review/Tablebase.tsx` shows it.

- Answers are kept in the browser's storage (the last 250 positions), so the same position is not asked about twice.
- With no connection, or when the service is busy, the panel says that the exact result is not available and the rest of
  the app carries on.
- The Lichess service describes the position from the side to move. The panel turns that round, so a win for Black reads
  "Black wins". A win that only works by ignoring the fifty-move rule is said to be so.
- Positions with more pieces than that, and positions the tablebase does not accept, show no tablebase panel at all.

## Keys

- **Play a move without a mouse or touch:** Tab to the board. The arrow keys choose a square, Enter or Space picks a piece
  up and puts it down, and Escape puts it back. A screen reader hears the piece on each square and where it can go.
- **Walk through a game:** the left and right arrow keys step back and forward through the moves; up and down jump to the
  start and to the latest move. This works in games, reviews and on the analysis board.
- **In a game:** `F` turns the board round. `U` takes back your last move against a bot, the same as the Undo button.
- **Draw arrows and marks:** with a mouse, drag with the right button to draw an arrow, and click a square with the right
  button to mark it. Shift and Alt give other colours.

## How puzzles work

- **Where they live.** `scripts/puzzles.mjs` picks well-tested puzzles from the open Lichess database and writes them to
  `public/puzzles`. They are not part of the app's code: it fetches the files it needs, then quietly saves the rest for
  offline use. `src/puzzles/source.ts` is the only place that knows this, so a real database can take over later.
- **Rating.** Glicko-2, the same method Lichess uses: big steps at first, smaller ones as it becomes sure. Only the first
  try at a rated puzzle counts, and a hint or the solution counts as a miss. `src/core/glicko.ts`
- **Second chances.** A missed puzzle comes back after 1 day, then 3, 7, 16 and 35. Another miss starts it over.
- **Battles.** The bot gets the same puzzles and has to find the moves with the same thinking it uses in games.
- Any move that gives checkmate is accepted, even when the listed answer is a different one.

To choose puzzles again, download `lichess_db_puzzle.csv.zst` from https://database.lichess.org/#puzzles and run
`node scripts/puzzles.mjs path/to/lichess_db_puzzle.csv.zst`.

## How learning works

- **Lessons** are plain data in `src/learn/lessons`: positions, texts, and what to do. All texts are our own. Many tactics and
  checkmate positions are moments from real games, taken from the open Lichess puzzle database.
- **Every position is checked.** `tests/learn.test.ts` checks the rules side, such as legal moves and whether an exercise can be
  done in the moves it promises. `tests/strength/learn.test.ts` asks Stockfish whether each answer is right, whether another
  move is just as good, and whether claims about who is winning are true.
- **Opening trainer.** You are led through a line, then play it from memory. Lines come back after 1 day, then 3, 7, 16 and 35.
- **Opening explorer.** The numbers come from rated Lichess games of December 2013: 1600 and up on average, no bullet. To
  rebuild them, see `scripts/explorer.mjs`.
- **Endgame practice.** Stockfish answers at full strength and also watches your moves. `tests/strength/trainers.test.ts` plays
  every endgame through to make sure its goal can be reached.

## Licences

Puzzles and explorer games come from the public domain (CC0) database at https://database.lichess.org.

Exact endgame results come from the free Lichess tablebase at https://tablebase.lichess.ovh, which runs on the Syzygy
tablebases of Ronald de Man, with the seven-piece tables made by Bojun Guo and Ronald de Man.

Opening names come from the public domain (CC0) collection at https://github.com/lichess-org/chess-openings.

The computer opponent is Stockfish 19 through Stockfish.js 19.0.2, under the GPL version 3. It runs unchanged as a separate
program in its own worker. Its licence is in `public/engine/COPYING.txt` and its source is at
https://github.com/nmrugg/stockfish.js/tree/v19.0.2. Everything else is listed on the app's Credits page.
