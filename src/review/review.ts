import { Chess } from 'chess.js'
import type { ImportedGame } from '../core/pgn'
import { resultOnBoard } from '../core/rules'
import type { Color } from '../core/types'
import { Engine } from '../engine/engine'
import { load, save } from '../storage/local'
import { gameAccuracy, gradeMove, LIMITS, type Eval, type GradedMove } from './grade'
import { nameOpenings, positionKey, type OpeningName } from './openingNames'

const KEEP = 40
const PV_KEPT = 10

interface Stored {
  key: string
  /** One entry per position: score, then for each line its score and moves. */
  evals: [number, ...[number, string][]][]
}

/** Limited by work done, not by time, so every device reaches the same verdict. The time is only a safety net. */
const QUICK = { nodes: 100_000, moveTimeMs: 2000 }
const DEEP = { nodes: 400_000, moveTimeMs: 5000 }
const STRETCH = 10

/**
 * Makes neighbouring positions agree. The position after a move was searched on its own, so its score
 * says more about that move than the guess made one move earlier. `shaky` lists the positions where
 * this knocked the engine's first choice off the top, which deserve another look.
 */
export function settle(raw: (Eval | null)[], ucis: string[]): { evals: (Eval | null)[]; shaky: number[] } {
  const evals = [...raw]
  const shaky: number[] = []
  for (let i = ucis.length - 1; i >= 0; i--) {
    const e = evals[i]
    const next = evals[i + 1]
    if (!e?.lines.length || !next) continue
    // A mate is one move further away from here than from the position after the move.
    const score = next.score < -9000 ? -next.score - 1 : -next.score
    const listed = e.lines.find((l) => l.move === ucis[i])
    if (!listed && score <= e.score) continue
    const mine = { move: ucis[i], score, pv: [ucis[i], ...(next.lines[0]?.pv ?? [])].slice(0, PV_KEPT) }
    // On equal scores the engine's own order stands.
    const lines = (listed ? e.lines.map((l) => (l === listed ? mine : l)) : [mine, ...e.lines]).sort((a, b) => b.score - a.score)
    if (listed === e.lines[0] && lines[0] !== mine) shaky.push(i)
    evals[i] = { score: lines[0].score, lines: lines.slice(0, Math.max(2, e.lines.length)) }
  }
  return { evals, shaky }
}

/** What the rules say about a finished position, so the engine is never asked about one. */
export function finished(chess: Chess): Eval | null {
  const r = resultOnBoard(chess)
  return r && { score: r.winner ? -10_000 : 0, lines: [] }
}

/**
 * Analyses every position of a game. A quick pass covers everything, then the moves that look like
 * mistakes or strokes of genius get a second, deeper look before the verdict stands.
 */
export class Review {
  readonly fens: string[]
  readonly ucis: string[]
  readonly first: Color
  evals: (Eval | null)[] = []
  graded: (GradedMove | null)[] = []
  openings: (OpeningName | null)[] = []
  status: 'working' | 'done' | 'error' = 'working'
  /** From 0 to 1. */
  progress = 0
  version = 0
  /** Straight from the engine, before neighbours were compared. */
  private raw: (Eval | null)[]
  /** Settles once the opening names are in, or cannot be had. */
  readonly named: Promise<void>
  private shaky: number[] = []
  private verdicts: { facts: string; graded: GradedMove }[] = []
  private lastBook = 0
  private listeners = new Set<() => void>()
  private engines: Engine[] = []
  private closed = false
  private key: string

  constructor(private game: ImportedGame, private makeEngine: () => Engine, workers = defaultWorkers()) {
    const chess = new Chess(game.startFen)
    this.first = chess.turn()
    this.fens = [chess.fen()]
    this.raw = [finished(chess)]
    this.ucis = game.moves.map((m) => {
      const { lan } = chess.move(m)
      this.fens.push(chess.fen())
      this.raw.push(finished(chess))
      return lan
    })
    this.key = positionKey(['1', game.startFen.replaceAll(' ', '_'), ...this.ucis].join('/'))
    const kept = this.recall()
    // The names only add to the review, so it never waits for them or fails with them.
    const named = (this.named = nameOpenings(this.fens).then(
      (names) => {
        this.openings = names
        this.lastBook = names.findLastIndex((n) => n)
        if (this.closed) return
        this.grade()
        this.changed()
      },
      () => {},
    ))
    if (kept) {
      this.raw = kept
      this.progress = 1
      this.status = 'done'
    }
    this.grade()
    if (!kept) void this.run(workers, named)
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  private changed() {
    this.version++
    this.listeners.forEach((fn) => fn())
  }

  /** The most recent named opening after `at` moves. */
  openingAt(at: number): OpeningName | null {
    return this.openings.slice(0, at + 1).findLast((n) => n) ?? null
  }
  accuracy(side: Color): number | null {
    return this.status === 'done' ? gameAccuracy(this.evals as Eval[], this.graded, side, this.first) : null
  }
  sideOf(move: number): Color {
    return (move % 2 === 0) === (this.first === 'w') ? 'w' : 'b'
  }
  /** Moves by one side that were mistakes or blunders, by index. */
  mistakes(side: Color): number[] {
    return this.graded.flatMap((g, i) => (g && this.sideOf(i) === side && g.loss >= LIMITS.mistake ? [i] : []))
  }

  private grade() {
    const settled = settle(this.raw, this.ucis)
    this.evals = settled.evals
    this.shaky = settled.shaky
    this.graded = this.ucis.map((uci, i) => {
      const before = this.evals[i]
      const after = this.evals[i + 1]
      if (!before || !after) return null
      // Every new score regrades the game, but most moves are not affected by it.
      const inBook = i < this.lastBook
      const facts = [before.score, before.lines.map((l) => l.move + l.score), after.score, inBook].join()
      const known = this.verdicts[i]
      if (known?.facts === facts) return known.graded
      const graded = gradeMove({ fen: this.fens[i], uci, before, after, inBook })
      this.verdicts[i] = { facts, graded }
      return graded
    })
  }

  private async run(workers: number, named: Promise<void>) {
    const deep = new Set<number>()
    const doubtful = () => {
      const found = new Set(this.shaky.flatMap((i) => [i, i + 1]))
      this.graded.forEach((g, i) => {
        if (g && (g.loss >= LIMITS.inaccuracy - 1 || g.grade === 'brilliant')) found.add(i).add(i + 1)
      })
      return [...found].filter((i) => !deep.has(i) && this.raw[i]!.lines.length).sort((a, b) => a - b)
    }
    try {
      await this.pass(this.raw.flatMap((e, i) => (e ? [] : [i])), workers, QUICK, 0, 0.6)
      await named
      // A deeper look can raise new doubts about the moves next to it, but this settles quickly.
      for (const [from, share] of [[0.6, 0.3], [0.9, 0.07], [0.97, 0.03]]) {
        const list = this.closed ? [] : doubtful()
        if (!list.length) break
        list.forEach((i) => deep.add(i))
        await this.pass(list, workers, DEEP, from, share)
      }
      if (this.closed) return
      this.progress = 1
      this.status = 'done'
      this.store()
    } catch {
      if (this.closed) return
      this.status = 'error'
    }
    this.stopEngines()
    this.changed()
  }

  private async pass(list: number[], workers: number, limit: typeof QUICK, from: number, share: number) {
    // Each stretch of the game is walked backwards, so what the engine learnt about later positions
    // helps with the earlier ones. Every stretch starts fresh, whichever engine takes it: that way
    // the same game gets the same verdict every time.
    const stretches: number[][] = []
    for (let i = 0; i < list.length; i += STRETCH) stretches.push(list.slice(i, i + STRETCH).reverse())
    let done = 0
    await Promise.all(
      Array.from({ length: Math.min(workers, stretches.length) }, async (_, w) => {
        for (let mine = stretches.shift(); mine; mine = stretches.shift())
          for (const i of mine) {
            if (this.closed) return
            const engine = (this.engines[w] ??= this.makeEngine())
            const r = await engine.search({ startFen: this.game.startFen, moves: this.ucis.slice(0, i), lines: 2, limit, fresh: i === mine[0] })
            if (this.closed) return
            this.raw[i] = {
              score: r.lines[0]?.score ?? 0,
              lines: r.lines.map((l) => ({ ...l, pv: l.pv.slice(0, PV_KEPT) })),
            }
            this.progress = from + (share * ++done) / list.length
            this.grade()
            this.changed()
          }
      }),
    )
  }

  private store() {
    const entry: Stored = {
      key: this.key,
      evals: this.raw.map((e) => [e!.score, ...e!.lines.map((l): [number, string] => [l.score, l.pv.join(' ')])]),
    }
    const old = (load<Stored[]>('reviews') ?? []).filter((r) => r?.key !== this.key)
    // When storage is tight, keep fewer rather than none.
    for (let n = KEEP - 1; n >= 0; n = Math.floor(n / 2)) {
      if (save('reviews', [entry, ...old.slice(0, n)]) || n === 0) return
    }
  }
  private recall(): Eval[] | null {
    try {
      const found = load<Stored[]>('reviews')?.find((r) => r.key === this.key)
      if (!found || found.evals.length !== this.fens.length) return null
      return found.evals.map(([score, ...lines], i) => {
        const evalOf = { score: Number(score), lines: lines.map(([s, pv]) => ({ score: s, pv: pv.split(' '), move: pv.split(' ')[0] })) }
        // Saved data is only trusted as far as its moves can be played here.
        for (const l of evalOf.lines) new Chess(this.fens[i]).move({ from: l.move.slice(0, 2), to: l.move.slice(2, 4), promotion: l.move[4] })
        return evalOf
      })
    } catch {
      return null
    }
  }

  private stopEngines() {
    this.engines.forEach((e) => e.dispose())
    this.engines = []
  }
  dispose() {
    this.closed = true
    this.stopEngines()
  }
}

/** Leaves room for the screen, and does not cook a phone. */
const defaultWorkers = () => Math.min(2, Math.max(1, Math.floor((globalThis.navigator?.hardwareConcurrency ?? 2) / 2) - 1))
