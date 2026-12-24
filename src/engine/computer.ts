import type { Game } from '../core/game'
import type { Color } from '../core/types'
import { Engine } from './engine'

/** Stockfish's lowest official strength setting. */
export const COMPUTER_ELO = 1320
export type ComputerStatus = 'idle' | 'thinking' | 'error'

const uci = (p: { from: string; to: string; promotion?: string }) => p.from + p.to + (p.promotion ?? '')
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Plays one side of a game: makes its moves and answers draw offers. */
export class ComputerPlayer {
  private engine: Engine | null = null
  private thinkingAbout: unknown = null
  private judging: unknown = null
  private closed = false
  private unsubscribe: () => void
  status: ComputerStatus = 'idle'

  constructor(
    private game: Game,
    private side: Color,
    private onStatus: () => void,
    /** Called with true or false once a draw offer has been considered. */
    private onDrawAnswer: (accepted: boolean) => void,
  ) {
    this.unsubscribe = game.subscribe(() => this.update())
    this.update()
  }

  private setStatus(s: ComputerStatus) {
    if (this.status === s || this.closed) return
    this.status = s
    this.onStatus()
  }

  private request(moveTimeMs: number, elo?: number) {
    this.engine ??= new Engine()
    const { config, plies } = this.game.state
    return this.engine.search({ startFen: config.startFen, moves: plies.map(uci), moveTimeMs, elo })
  }

  private update() {
    const { state } = this.game
    const myTurn = this.game.turn === this.side && !state.result && !state.paused
    if (myTurn) void this.think()
    else {
      if (this.thinkingAbout) this.engine?.stop()
      this.thinkingAbout = null
      if (this.status === 'thinking') this.setStatus('idle')
    }
    if (state.offer?.kind === 'draw' && state.offer.by !== this.side) void this.judgeDraw()
  }

  private async think() {
    const { plies } = this.game.state
    if (this.thinkingAbout === plies) return
    if (this.thinkingAbout) this.engine?.stop()
    this.thinkingAbout = plies
    this.setStatus('thinking')
    // Spend a small share of what is left, so it never loses on time by being slow.
    const left = this.game.timeLeft(this.side) ?? Infinity
    const pace = Math.min(1100, left / 40)
    try {
      const [{ move }] = await Promise.all([
        this.request(Math.max(20, Math.round(pace * 0.4)), COMPUTER_ELO),
        wait(pace * (0.6 + Math.random() * 0.4)),
      ])
      if (this.closed || this.thinkingAbout !== plies) return
      this.thinkingAbout = null
      this.setStatus('idle')
      if (move) this.game.move(move)
    } catch {
      this.broke()
    }
  }

  private async judgeDraw() {
    const { offer, plies } = this.game.state
    if (this.judging === offer) return
    this.judging = offer
    try {
      const { score } = await this.request(400)
      if (this.closed || this.game.state.offer !== offer) return
      // The score is from the side to move, so turn it around when that is not the computer.
      const mine = this.game.turn === this.side ? score : -score
      const accept = mine <= -150 || (mine <= 20 && plies.length >= 40)
      this.game.answerOffer(accept)
      this.onDrawAnswer(accept)
    } catch {
      this.broke()
    }
  }

  private broke() {
    if (this.closed) return
    this.engine?.dispose()
    this.engine = null
    this.thinkingAbout = null
    this.judging = null
    if (this.game.state.offer) this.game.answerOffer(false)
    this.setStatus('error')
  }

  retry() {
    this.setStatus('idle')
    this.update()
  }

  dispose() {
    this.closed = true
    this.unsubscribe()
    this.engine?.dispose()
  }
}
