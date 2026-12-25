import { useSyncExternalStore } from 'react'
import { readBot, sparringPartner } from '../bots/custom'
import { LIMITER_MIN } from '../bots/brain'
import type { Bot } from '../bots/types'
import { Coach } from '../coach/coach'
import { readCoach, type CoachConfig } from '../coach/coaches'
import { Game, type GameConfig, type GameState, type Player } from '../core/game'
import { exportPgn, resultCode } from '../core/pgn'
import { DEFAULT_POSITION } from '../core/rules'
import type { TimeControl } from '../core/timeControl'
import { other, type Color, type MoveInput } from '../core/types'
import { ComputerPlayer } from '../engine/computer'
import { Engine } from '../engine/engine'
import { workerPort } from '../engine/port'
import { bookGame, updateCareer, whyNot } from '../career/career'
import { playSound } from '../sound/sound'
import { keepGame } from '../storage/games'
import { load, save } from '../storage/local'

export interface NewGame {
  opponent: 'local' | Bot
  /** Makes the opponent teach as it plays. */
  coach?: CoachConfig
  /** Your colour against a bot. */
  color: Color
  names: Record<Color, string>
  timeControl: TimeControl
  startFen?: string
}

export interface Notice {
  id: number
  text: string
}

const LOW_TIME = 10_000
/** Moves to wait before offering the computer another draw. */
const DRAW_COOLDOWN = 6

/**
 * The game in progress and everything that keeps it going while you look at another page:
 * the computer player, queued premoves, the flag timer, sounds and saving.
 */
class Session {
  game: Game | null = null
  computer: ComputerPlayer | null = null
  coach: Coach | null = null
  premoves: MoveInput[] = []
  notice: Notice | null = null
  /** The last thing the bot said. */
  speech: Notice | null = null
  /** Bumped on every change, so React knows when to look again. */
  version = 0
  private listeners = new Set<() => void>()
  private flagTimer: ReturnType<typeof setTimeout> | undefined
  private lowTimer: ReturnType<typeof setTimeout> | undefined
  private unsubscribe: (() => void) | null = null
  private seen: GameState | null = null
  private warned = new Set<Color>()
  private drawRefusedAt = -Infinity

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  private changed = () => {
    this.version++
    this.listeners.forEach((fn) => fn())
  }

  say(text: string) {
    this.notice = { id: Date.now(), text }
    this.changed()
  }

  /** The side played by the person, or null when both sides are. */
  get you(): Color | null {
    const p = this.game?.state.config.players
    if (!p) return null
    return p.w.kind === 'computer' ? 'b' : p.b.kind === 'computer' ? 'w' : null
  }

  get bot(): Bot | null {
    const p = this.game?.state.config.players
    const computer = p && [p.w, p.b].find((x) => x.kind === 'computer')
    // Games saved before bots existed were all played at Stockfish's lowest setting.
    return computer ? (readBot(computer.bot) ?? sparringPartner(LIMITER_MIN)) : null
  }

  start(opts: NewGame) {
    const human = (c: Color): Player => ({ kind: 'human', name: opts.names[c].trim() || (c === 'w' ? 'White' : 'Black') })
    const { opponent } = opts
    const bot: Player | null = opponent === 'local' ? null : { kind: 'computer', name: opponent.name, bot: opponent }
    const config: GameConfig = {
      id: crypto.randomUUID?.() ?? String(Date.now()),
      players: bot
        ? opts.color === 'w'
          ? { w: { kind: 'human', name: 'You' }, b: bot }
          : { w: bot, b: { kind: 'human', name: 'You' } }
        : { w: human('w'), b: human('b') },
      timeControl: opts.timeControl,
      startFen: opts.startFen ?? DEFAULT_POSITION,
      startedAt: Date.now(),
      ...(bot && opts.coach && { coach: opts.coach }),
    }
    this.open(new Game(config))
  }

  rematch() {
    if (!this.game) return
    const { config } = this.game.state
    this.open(
      new Game({
        ...config,
        helped: undefined,
        id: crypto.randomUUID?.() ?? String(Date.now()),
        // Swap colours, as players do over the board.
        players: { w: config.players.b, b: config.players.w },
        startedAt: Date.now(),
      }),
    )
  }

  restore() {
    const saved = load<GameState>('game')
    if (!saved) return
    try {
      this.open(Game.restore(saved))
    } catch {
      save('game', null)
    }
  }

  close() {
    this.detach()
    this.game = null
    save('game', null)
    this.changed()
  }

  private detach() {
    clearTimeout(this.flagTimer)
    clearTimeout(this.lowTimer)
    this.unsubscribe?.()
    this.computer?.dispose()
    this.computer = null
    this.coach?.dispose()
    this.coach = null
    this.premoves = []
    this.notice = null
    this.speech = null
    this.warned.clear()
    this.drawRefusedAt = -Infinity
  }

  private open(game: Game) {
    this.detach()
    this.game = game
    this.seen = game.state
    this.unsubscribe = game.subscribe(this.onGame)
    const you = this.you
    if (you && !game.over)
      this.computer = new ComputerPlayer(game, other(you), this.bot!, {
        onStatus: this.changed,
        onSpeech: (text) => {
          this.speech = { id: Date.now(), text }
          this.changed()
        },
        onDrawAnswer: (accepted) => {
          if (accepted) return
          this.drawRefusedAt = game.state.plies.length
          this.say(`Draw declined. ${this.bot!.name} wants to play on.`)
        },
      })
    const coach = readCoach(game.state.config.coach)
    if (you && coach && !game.over) {
      game.state = { ...game.state, config: { ...game.state.config, coach } }
      this.coach = new Coach(game, you, () => new Engine(workerPort()), this.changed)
    }
    this.onGame()
  }

  private onGame = () => {
    const game = this.game!
    const { state } = game
    const before = this.seen!
    this.seen = state
    this.sounds(before, state)
    this.armTimers()
    if (state.result && !before.result) this.keep(state)
    if (state.result) this.premoves = []
    else if (this.premoves.length && game.turn === this.you && !state.paused)
      // A beat, so you see the reply before your premove answers it.
      setTimeout(() => this.playPremove(state), 90)
    save('game', game.snapshot())
    this.changed()
  }

  /** Finished games go on the list on the Games page, ready to be reviewed. */
  private keep(state: GameState) {
    const { config, plies, result } = state
    if (!plies.length) return
    const { you } = this
    if (you) {
      updateCareer((c) => bookGame(c, state, you, Date.now()))
      if (result!.winner === you) setTimeout(() => playSound('solved'), 650)
    }
    keepGame({
      id: config.id,
      pgn: exportPgn(state),
      white: config.players.w.name,
      black: config.players.b.name,
      result: resultCode(result),
      you: this.you,
      moves: Math.ceil(plies.length / 2),
      endedAt: Date.now(),
    })
  }

  private sounds(before: GameState, now: GameState) {
    if (now.plies.length > before.plies.length) {
      const last = now.plies.at(-1)!
      if (now.result) playSound('end')
      else if (last.san.endsWith('+')) playSound('check')
      else if (last.promotion) playSound('promote')
      else if (last.captured) playSound('capture')
      else if (last.san.startsWith('O-O')) playSound('castle')
      else playSound('move')
    } else if (now.result && !before.result) playSound('end')
    else if (now.plies.length < before.plies.length) playSound('move')
  }

  private armTimers() {
    clearTimeout(this.flagTimer)
    clearTimeout(this.lowTimer)
    const game = this.game!
    const side = game.state.clock?.running
    if (!side || game.over) return
    const left = game.timeLeft(side)!
    this.flagTimer = setTimeout(() => {
      // Timers can fire a hair early. If the flag has not fallen yet, look again.
      if (!game.checkFlag()) this.armTimers()
    }, left + 2)
    const base = game.state.config.timeControl!.baseSec * 1000
    const mine = this.you === null || this.you === side
    if (mine && base > LOW_TIME * 2 && !this.warned.has(side) && left > LOW_TIME)
      this.lowTimer = setTimeout(() => {
        this.warned.add(side)
        playSound('low-time')
      }, left - LOW_TIME)
  }

  move(input: MoveInput): boolean {
    if (this.coach) {
      void this.coach.play(input)
      return true
    }
    const ok = !!this.game?.move(input)
    if (!ok) playSound('refuse')
    return ok
  }

  addPremove(input: MoveInput) {
    this.premoves = [...this.premoves, input]
    this.changed()
  }
  clearPremoves() {
    if (!this.premoves.length) return
    this.premoves = []
    this.changed()
  }
  private playPremove(state: GameState) {
    const game = this.game
    if (!game || game.state !== state || !this.premoves.length) return
    const [next, ...rest] = this.premoves
    this.premoves = rest
    // If the reply made the premove illegal, the rest of the plan no longer makes sense either.
    if (!game.move(next)) {
      this.premoves = []
      this.changed()
    }
  }

  /** How many moves a takeback against the computer would undo. 0 means there is nothing to undo. */
  get takebackCount(): number {
    const { game, you } = this
    if (!game || game.over || !you) return 0
    const n = game.turn === you ? 2 : 1
    return game.state.plies.length >= n ? n : 0
  }
  takeback() {
    const { game, you } = this
    if (!game) return
    this.premoves = []
    // A move the coach is still holding was never played, so letting go of it is the whole undo.
    if (this.coach?.pending) return this.coach.takeBack()
    if (you) {
      if (!this.takebackCount) return
      const first = !whyNot(game.state)
      game.setHelped()
      game.takeback(this.takebackCount)
      if (first) this.say('This game no longer counts for your rating.')
    } else if (game.state.plies.length) game.offer('takeback', other(game.turn))
  }

  /** Why a draw cannot be offered right now, or null when it can. */
  get drawBlocked(): string | null {
    const { game, you } = this
    if (!game || game.over) return 'The game is over.'
    if (game.state.paused) return 'The game is paused.'
    if (!game.state.plies.length) return 'Play a move first.'
    if (!you) return null
    if (game.state.offer) return `${this.bot!.name} is thinking about your offer.`
    if (game.turn !== you) return 'Wait for your turn.'
    if (game.state.plies.length - this.drawRefusedAt < DRAW_COOLDOWN) return 'Play a few more moves before asking again.'
    return null
  }
  offerDraw() {
    if (this.drawBlocked) return this.say(this.drawBlocked)
    this.game!.offer('draw', this.you ?? this.game!.turn)
  }

  /** Lets go of the game without saving it, because a backup is about to take its place. */
  forget() {
    this.game = null
  }

  saveNow = () => {
    if (this.game) save('game', this.game.snapshot())
  }
}

export const session = new Session()
session.restore()
addEventListener('pagehide', session.saveNow)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') session.saveNow()
})

/** Re-renders whenever the session changes. */
export function useSession(): Session {
  useSyncExternalStore(session.subscribe, () => session.version)
  return session
}
