import { Chess } from 'chess.js'
import { boardEvent, Chatter } from '../bots/chat'
import { searchTime, thinkTime } from '../bots/pace'
import { decide } from '../bots/player'
import type { Bot } from '../bots/types'
import type { Game, GameState } from '../core/game'
import type { Color, PromotionPiece, Square } from '../core/types'
import { Engine } from './engine'
import { workerPort } from './port'

export type ComputerStatus = 'idle' | 'thinking' | 'error'

const uci = (p: { from: string; to: string; promotion?: string }) => p.from + p.to + (p.promotion ?? '')
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export interface ComputerEvents {
  onStatus: () => void
  onDrawAnswer: (accepted: boolean) => void
  onSpeech: (text: string) => void
}

/** Plays one side of a game as a bot: makes its moves, answers draw offers and talks. */
export class ComputerPlayer {
  private engine: Engine | null = null
  private thinkingAbout: unknown = null
  private judging: unknown = null
  private closed = false
  private unsubscribe: () => void
  private chatter: Chatter
  private seen: GameState
  status: ComputerStatus = 'idle'

  constructor(private game: Game, private side: Color, private bot: Bot, private events: ComputerEvents) {
    this.chatter = new Chatter(bot)
    this.seen = game.state
    this.unsubscribe = game.subscribe(() => this.update())
    // Load the engine now, so it is ready once the memorised opening moves run out.
    void this.brain
    if (!game.state.plies.length) this.speak(this.chatter.say('hello', 0))
    this.update()
  }

  private speak(text: string | null) {
    if (text && !this.closed) this.events.onSpeech(text)
  }

  private setStatus(s: ComputerStatus) {
    if (this.status === s || this.closed) return
    this.status = s
    this.events.onStatus()
  }

  private get brain() {
    return (this.engine ??= new Engine(workerPort()))
  }

  private update() {
    const { state } = this.game
    const before = this.seen
    this.seen = state
    if (state.plies.length < before.plies.length) this.chatter.forget()
    const event = boardEvent(before, state, this.side)
    if (event) this.speak(this.chatter.say(event, state.plies.length))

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
    const { plies, config } = this.game.state
    if (this.thinkingAbout === plies) return
    if (this.thinkingAbout) this.engine?.stop()
    this.thinkingAbout = plies
    this.setStatus('thinking')
    const started = Date.now()
    const { elo } = this.bot
    const last = plies.at(-1)
    const left = this.game.timeLeft(this.side)
    const legal = new Chess(this.game.fen).moves({ verbose: true })
    const pace = thinkTime(
      {
        elo,
        timeControl: config.timeControl,
        left,
        legalMoves: legal.length,
        recapture: !!last?.captured && legal.some((m) => m.to === last.to),
        ply: plies.length,
      },
      Math.random,
    )
    try {
      const { move, before, after } = await decide(this.brain, this.bot, {
        startFen: config.startFen,
        moves: plies.map(uci),
        fen: this.game.fen,
        searchMs: searchTime(elo, pace),
        hurry: left !== null && left < 8000,
      })
      if (this.closed || this.thinkingAbout !== plies) return
      this.speak(this.chatter.say(this.chatter.judge(before, after), plies.length))
      // Moves known by heart come quickly.
      await wait((before === null ? pace * 0.5 : pace) - (Date.now() - started))
      if (this.closed || this.thinkingAbout !== plies) return
      this.thinkingAbout = null
      this.setStatus('idle')
      if (move)
        this.game.move({
          from: move.slice(0, 2) as Square,
          to: move.slice(2, 4) as Square,
          promotion: (move[4] || undefined) as PromotionPiece | undefined,
        })
    } catch {
      this.broke()
    }
  }

  private async judgeDraw() {
    const { offer, plies, config } = this.game.state
    if (this.judging === offer) return
    this.judging = offer
    try {
      const { score } = await this.brain.search({
        startFen: config.startFen,
        moves: plies.map(uci),
        limit: { moveTimeMs: 400 },
      })
      if (this.closed || this.game.state.offer !== offer) return
      // The score is from the side to move, so turn it around when that is not the bot.
      const mine = this.game.turn === this.side ? score : -score
      const accept = mine <= -150 || (mine <= 20 && plies.length >= 40)
      this.game.answerOffer(accept)
      this.events.onDrawAnswer(accept)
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
