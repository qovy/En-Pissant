import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { resolve } from 'node:path'
import { Chess } from 'chess.js'
import { decide } from '../../src/bots/player'
import type { Bot } from '../../src/bots/types'
import { Engine, type UciPort } from '../../src/engine/engine'
import { resultOnBoard } from '../../src/core/rules'

/** The very same Stockfish build the app ships, run as a separate program. */
function processPort(): UciPort {
  const child = spawn('node', [resolve('node_modules/stockfish/bin/stockfish-19-lite-single.js')], { stdio: ['pipe', 'pipe', 'ignore'] })
  return {
    send: (c) => void child.stdin.write(`${c}\n`),
    listen(onLine, onError) {
      createInterface({ input: child.stdout }).on('line', onLine)
      child.on('error', onError)
    },
    close: () => void child.kill(),
  }
}

export const engine = () => new Engine(processPort())

export type Contender = Pick<Bot, 'elo' | 'style' | 'openings'>
export const bot = (elo: number, style: Bot['style'] = 'balanced', openings: string[] = []): Contender => ({ elo, style, openings })

/** Small repeatable random numbers, so a failing match can be replayed. */
export function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Short, level openings, so games differ even between strong bots. */
const STARTS = [
  'e4 e5 Nf3 Nc6', 'd4 d5 c4 e6', 'e4 c5 Nf3 d6', 'd4 Nf6 c4 g6', 'e4 e6 d4 d5',
  'c4 e5 Nc3 Nf6', 'e4 c6 d4 d5', 'Nf3 d5 g3 Nf6', 'e4 d6 d4 Nf6', 'd4 d5 Nf3 Nf6',
]

export interface GameRecord {
  /** Score for the first player: 1, 0.5 or 0. */
  score: number
  moves: string[]
  end: string
  /** What each engine-judged move gave away, in centipawns, while the game was still open. */
  losses: number[]
}

async function playGame(e: Engine, a: Contender, b: Contender, i: number, searchMs: number, rng: () => number): Promise<GameRecord> {
  const chess = new Chess()
  for (const san of STARTS[(i >> 1) % STARTS.length].split(' ')) chess.move(san)
  const aIsWhite = i % 2 === 0
  const moves = chess.history({ verbose: true }).map((m) => m.lan)
  const startFen = new Chess().fen()
  const losses: number[] = []
  while (true) {
    const r = resultOnBoard(chess)
    const mine = (w: 'w' | 'b' | null) => (w === null ? 0.5 : (w === 'w') === aIsWhite ? 1 : 0)
    if (r) return { score: mine(r.winner), moves: chess.history(), end: r.reason, losses }
    if (moves.length >= 300) return { score: 0.5, moves: chess.history(), end: 'too long', losses }
    const player = (chess.turn() === 'w') === aIsWhite ? a : b
    const { move, before, after } = await decide(e, player, { startFen, moves, fen: chess.fen(), searchMs }, rng)
    if (before !== null && after !== null && Math.abs(before) < 700) losses.push(before - after)
    // chess.js throws here if a bot ever picks an illegal move.
    chess.move({ from: move!.slice(0, 2), to: move!.slice(2, 4), promotion: move![4] })
    moves.push(move!)
  }
}

/** Plays `games` games, swapping colours, on several engines at once. */
export async function match(a: Contender, b: Contender, games: number, { engines = 1, searchMs = 40, seed = 1 } = {}) {
  const records: GameRecord[] = []
  let next = 0
  await Promise.all(
    Array.from({ length: engines }, async () => {
      const e = engine()
      try {
        while (next < games) {
          const i = next++
          records.push(await playGame(e, a, b, i, searchMs, seeded(seed * 1000 + i)))
        }
      } finally {
        e.dispose()
      }
    }),
  )
  const points = records.reduce((s, r) => s + r.score, 0)
  return { points, games, rate: points / games, records }
}

