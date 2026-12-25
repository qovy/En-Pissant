import { Chess } from 'chess.js'
import { flagged, newClock, pressClock, remaining, startClock, stopClock, type ClockState } from './clock'
import { cannotMate, resultOnBoard, type GameResult } from './rules'
import type { Bot } from '../bots/types'
import type { CoachConfig } from '../coach/coaches'
import type { TimeControl } from './timeControl'
import { other, type Color, type MoveInput, type PieceSymbol, type PromotionPiece, type Square } from './types'

export interface Player {
  kind: 'human' | 'computer'
  name: string
  /** Who the computer is playing as. A full copy, so editing or deleting a bot never touches old games. */
  bot?: Bot
}

export interface GameConfig {
  id: string
  players: Record<Color, Player>
  timeControl: TimeControl
  startFen: string
  startedAt: number
  /** Present when the computer is also coaching. */
  coach?: CoachConfig
  /** You took a move back against the computer, so the game no longer counts for your rating. */
  helped?: boolean
}

export interface Ply {
  color: Color
  from: Square
  to: Square
  piece: PieceSymbol
  promotion?: PromotionPiece
  captured?: PieceSymbol
  san: string
  /** Position after the move. */
  fen: string
  /** Both clocks after the move. Null in untimed games. */
  clock: { w: number; b: number } | null
}

export interface Offer {
  kind: 'draw' | 'takeback'
  by: Color
}

/** Plain data, so it can be saved, restored and later sent to a server as is. */
export interface GameState {
  config: GameConfig
  plies: Ply[]
  clock: ClockState | null
  paused: boolean
  offer: Offer | null
  result: GameResult | null
}

/**
 * One game of chess. Owns the rules, clocks, offers and result, and nothing about the screen.
 * Every change produces a new `state` object, so React can compare by reference.
 */
export class Game {
  private chess: Chess
  private listeners = new Set<() => void>()
  state: GameState

  constructor(config: GameConfig, saved?: GameState) {
    this.chess = new Chess(config.startFen)
    this.state = {
      config,
      plies: [],
      clock: config.timeControl ? newClock(config.timeControl.baseSec * 1000) : null,
      paused: false,
      offer: null,
      result: null,
    }
    if (saved) {
      // Replay instead of trusting saved positions, so a damaged save cannot create an illegal game.
      for (const p of saved.plies) this.chess.move({ from: p.from, to: p.to, promotion: p.promotion })
      this.state = saved
    } else {
      this.state = { ...this.state, result: resultOnBoard(this.chess) }
    }
  }

  static restore(saved: GameState): Game {
    return new Game(saved.config, saved)
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  getState = () => this.state

  private set(patch: Partial<GameState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((fn) => fn())
  }

  get turn(): Color {
    return this.chess.turn()
  }
  get fen(): string {
    return this.chess.fen()
  }
  get over(): boolean {
    return this.state.result !== null
  }

  /** Plays a move if it is legal. Returns the ply, or null when it was refused. */
  move(input: MoveInput, now = Date.now()): Ply | null {
    this.checkFlag(now)
    if (this.over || this.state.paused) return null
    const side = this.turn
    let made
    try {
      made = this.chess.move(input)
    } catch {
      return null
    }
    let { clock } = this.state
    if (clock) {
      // White's first move is free: the clock only starts once the game is really under way.
      const first = this.state.plies.length === 0
      const inc = first ? 0 : (this.state.config.timeControl?.incSec ?? 0) * 1000
      clock = pressClock(clock, side, inc, now)
    }
    const result = resultOnBoard(this.chess)
    if (result && clock) clock = stopClock(clock, now)
    const ply: Ply = {
      color: side,
      from: made.from,
      to: made.to,
      piece: made.piece,
      promotion: made.promotion as PromotionPiece | undefined,
      captured: made.captured,
      san: made.san,
      fen: made.after,
      clock: clock && { w: clock.w, b: clock.b },
    }
    // Making a move answers any offer still on the table with "no".
    this.set({ plies: [...this.state.plies, ply], clock, result, offer: null })
    return ply
  }

  /** Ends the game if a flag has fallen. Safe to call as often as you like. */
  checkFlag(now = Date.now()): boolean {
    const { clock } = this.state
    if (!clock || this.over) return false
    const loser = flagged(clock, now)
    if (!loser) return false
    const winner = other(loser)
    this.end(
      cannotMate(this.chess, winner)
        ? { winner: null, reason: 'timeout-vs-insufficient' }
        : { winner, reason: 'timeout' },
      now,
    )
    return true
  }

  private end(result: GameResult, now: number) {
    const { clock } = this.state
    this.set({ result, clock: clock && stopClock(clock, now), offer: null, paused: false })
  }

  resign(side: Color, now = Date.now()) {
    if (!this.checkFlag(now) && !this.over) this.end({ winner: other(side), reason: 'resignation' }, now)
  }

  offer(kind: Offer['kind'], by: Color) {
    if (this.over || (kind === 'takeback' && this.state.plies.length === 0)) return
    this.set({ offer: { kind, by } })
  }

  answerOffer(accept: boolean, now = Date.now()) {
    const { offer } = this.state
    if (this.checkFlag(now) || !offer || this.over) return
    if (!accept) this.set({ offer: null })
    else if (offer.kind === 'draw') this.end({ winner: null, reason: 'agreement' }, now)
    else this.takeback(1, now)
  }

  /** Undoes `count` moves and puts both clocks back to what they showed at that point. */
  takeback(count: number, now = Date.now()) {
    if (this.checkFlag(now) || this.over) return
    const n = Math.min(count, this.state.plies.length)
    if (n === 0) return
    for (let i = 0; i < n; i++) this.chess.undo()
    const plies = this.state.plies.slice(0, -n)
    let { clock } = this.state
    if (clock) {
      const base = this.state.config.timeControl!.baseSec * 1000
      const last = plies.at(-1)
      clock = { ...newClock(base), ...(last?.clock ?? {}) }
      if (last && !this.state.paused) clock = startClock(clock, this.turn, now)
    }
    this.set({ plies, clock, offer: null })
  }

  setHelped() {
    this.set({ config: { ...this.state.config, helped: true } })
  }

  setCoach(coach: CoachConfig) {
    this.set({ config: { ...this.state.config, coach } })
  }

  pause(now = Date.now()) {
    if (this.checkFlag(now) || this.over || this.state.paused) return
    const { clock } = this.state
    this.set({ paused: true, clock: clock && stopClock(clock, now) })
  }

  resume(now = Date.now()) {
    if (!this.state.paused) return
    const { clock, plies } = this.state
    this.set({ paused: false, clock: clock && plies.length ? startClock(clock, this.turn, now) : clock })
  }

  timeLeft(side: Color, now = Date.now()): number | null {
    return this.state.clock && remaining(this.state.clock, side, now)
  }

  /** A copy that can be stored: running clocks are banked, so closing the app does not lose time. */
  snapshot(now = Date.now()): GameState {
    const { clock } = this.state
    if (this.over) return this.state
    return { ...this.state, offer: null, paused: this.state.plies.length > 0, clock: clock && stopClock(clock, now) }
  }
}
