import { Chess } from 'chess.js'
import type { Game, GameState, Ply } from '../core/game'
import type { Color, MoveInput, Square } from '../core/types'
import type { Engine, Line } from '../engine/engine'
import { Analyst, type Thought } from './analyst'
import { HELP, HELP_INFO, type CoachConfig, type Help } from './coaches'
import { aboutMyMove, aboutYourMove, hint, judge, warning, whyBad, type Hint, type Judged, type Note, type Say } from './explain'
import type { Taken } from './exchange'
import type { Threat } from './reasons'
import { VOICES, type Cue } from './voices'

const uciOf = (p: MoveInput) => p.from + p.to + (p.promotion ?? '')
const takenBy = (p?: Ply): Taken | null => (p?.captured ? { square: p.to, type: p.captured } : null)
/** With less time than this, checking a move would cost more than it saves. */
const HURRY_MS = 15_000

interface Study {
  plies: Ply[]
  fen: string
  thought: Promise<Thought | null>
  threat: Promise<Threat | null>
}

export interface Pending {
  move: MoveInput
  /** Set once the coach objects. Until then it is still looking. */
  warning: string | null
  /** The reply it is warning about. */
  reply: { from: Square; to: Square } | null
}

/**
 * Sits beside a game: studies each position on your turn, checks your moves before they are played,
 * and explains what happened. Everything it says comes from explain.ts.
 */
export class Coach {
  notes: Note[] = []
  hint: Hint | null = null
  pending: Pending | null = null
  /** True after asking for everything, whatever the amount of help. */
  revealed = false
  busy = false
  broken = false

  private engine: Engine | null = null
  private study: Study | null = null
  private seen: GameState
  private closed = false
  private unsubscribe: () => void
  private used = new Map<Cue, number>()
  /** Judgements of your moves, by move number in the game. */
  private judged = new Map<number, Judged>()

  constructor(
    private game: Game,
    private you: Color,
    private makeEngine: () => Engine,
    private changed: () => void,
  ) {
    this.seen = game.state
    const { plies } = game.state
    this.notes = [{ tone: 'plain', text: this.say(plies.length ? 'back' : 'hello'), from: 'little' }]
    this.unsubscribe = game.subscribe(() => this.update())
    void this.analyst
    if (this.yourTurn) this.think()
  }

  get config(): CoachConfig {
    return this.game.state.config.coach!
  }

  /** The notes to show at the chosen amount of help. */
  get visible(): Note[] {
    const rank = this.revealed ? 2 : HELP.indexOf(this.config.help)
    return this.notes.filter((n) => HELP.indexOf(n.from) <= rank)
  }
  get hasMore(): boolean {
    return this.visible.length < this.notes.length
  }
  reveal() {
    this.revealed = true
    this.changed()
  }

  setHelp(help: Help) {
    this.game.setCoach({ ...this.config, help })
  }

  private say: Say = (cue) => {
    const options = VOICES[this.config.id][cue]
    const n = this.used.get(cue) ?? Math.floor(Math.random() * options.length)
    this.used.set(cue, n + 1)
    return options[n % options.length]
  }

  private get analyst() {
    return new Analyst((this.engine ??= this.makeEngine()))
  }

  private get yourTurn() {
    return this.game.turn === this.you && !this.game.over
  }

  private position() {
    const { config, plies } = this.game.state
    return { startFen: config.startFen, moves: plies.map(uciOf) }
  }

  private think(): Study {
    const { plies } = this.game.state
    if (this.study?.plies === plies) return this.study
    const { fen } = this.game
    const thought = this.analyst.look(this.position())
    const threat = this.analyst.threat(fen)
    const study = { plies, fen, thought, threat }
    this.study = study
    thought.catch(() => this.broke(study))
    threat.catch(() => {})
    return study
  }

  private broke(study: Study) {
    if (this.closed || this.study !== study) return
    this.engine?.dispose()
    this.engine = null
    this.study = null
    this.pending = null
    this.busy = false
    this.broken = true
    this.changed()
  }
  retry() {
    this.broken = false
    if (this.yourTurn) this.think()
    this.changed()
  }

  /** Plays your move, unless the coach has something to say about it first. */
  async play(input: MoveInput): Promise<void> {
    const { game } = this
    if (this.pending || !this.yourTurn || game.state.paused) return
    const { plies } = game.state
    const { fen } = game
    const legal = new Chess(fen).moves()
    const left = game.timeLeft(this.you)
    if (this.broken || legal.length === 1 || (left !== null && left < HURRY_MS)) return void game.move(input)

    this.pending = { move: input, warning: null, reply: null }
    const pending = this.pending
    this.changed()
    const mine = () => !this.closed && this.pending === pending && game.state.plies === plies
    try {
      const study = this.think()
      const thought = await study.thought
      const threat = await study.threat
      if (!mine()) return
      if (!thought) return this.commit(input)
      const uci = uciOf(input)
      let reply: Line | null = null
      if (uci === thought.best.move && thought.best.pv.length > 1)
        reply = { move: thought.best.pv[1], score: -thought.best.score, pv: thought.best.pv.slice(1) }
      else {
        const p = this.position()
        reply = await this.analyst.after({ ...p, moves: [...p.moves, uci] })
        if (!mine()) return
      }
      const j = judge({ fen, uci, before: thought, reply, threat, taken: takenBy(plies.at(-1)) })
      this.judged.set(plies.length, j)
      if (j.loss < HELP_INFO[this.config.help].warnAt) return this.commit(input)
      this.pending = {
        move: input,
        warning: warning(j, this.say),
        reply: reply && { from: reply.move.slice(0, 2) as Square, to: reply.move.slice(2, 4) as Square },
      }
      this.changed()
    } catch {
      // The engine died. The game must go on without advice.
      if (mine()) this.commit(input)
    }
  }

  private commit(input: MoveInput) {
    this.pending = null
    this.game.move(input)
  }
  playAnyway() {
    if (this.pending?.warning) this.commit(this.pending.move)
  }
  takeBack() {
    if (!this.pending) return
    const warned = this.pending.warning
    this.pending = null
    this.judged.delete(this.game.state.plies.length)
    if (warned) this.notes = [{ tone: 'plain', text: this.say('undo'), from: 'little' }]
    this.changed()
  }

  /** Each call goes one step further: a nudge, then the piece, then the move. */
  async askHint() {
    if (!this.yourTurn || this.busy || this.pending) return
    if (this.hint?.step === 3) return
    const study = this.think()
    this.busy = true
    this.changed()
    const thought = await study.thought.catch(() => null)
    const threat = await study.threat.catch(() => null)
    if (this.closed || this.study !== study) return
    this.busy = false
    if (thought && !this.pending) {
      const step = ((this.hint?.step ?? 0) + 1) as 1 | 2 | 3
      this.hint = hint(step, { fen: study.fen, thought, threat, taken: takenBy(study.plies.at(-1)) }, this.say)
    }
    this.changed()
  }

  private update() {
    const { game } = this
    const { state } = game
    const before = this.seen
    this.seen = state
    if (state.result || state.paused || state.plies !== before.plies) this.pending = null
    if (state.plies === before.plies) {
      if (state.result && !before.result) this.finish()
      return this.changed()
    }
    this.hint = null
    this.busy = false
    this.revealed = false
    if (state.plies.length < before.plies.length) {
      for (const n of this.judged.keys()) if (n >= state.plies.length) this.judged.delete(n)
      this.notes = [{ tone: 'plain', text: this.say('undo'), from: 'little' }]
      if (this.yourTurn) this.think()
      return this.changed()
    }
    const last = state.plies.at(-1)!
    if (last.color === this.you) {
      // The study belongs to a position that is gone.
      this.study = null
      const j = this.judged.get(state.plies.length - 1)
      this.notes = j ? [aboutYourMove(j, this.say)] : []
    } else if (!state.result) void this.explainMyMove(state.plies)
    if (state.result) this.finish()
    this.changed()
  }

  private async explainMyMove(plies: Ply[]) {
    const study = this.think()
    try {
      const [thought, threat] = await Promise.all([study.thought, study.threat])
      if (this.closed || this.game.state.plies !== plies || this.game.over) return
      const fen = plies.at(-2)?.fen ?? this.game.state.config.startFen
      const mine = aboutMyMove(
        {
          fen,
          uci: uciOf(plies.at(-1)!),
          taken: takenBy(plies.at(-2)),
          next: thought?.best ?? null,
          was: this.judged.get(plies.length - 2)?.reply?.score ?? null,
          threat,
        },
        this.config.help,
        this.say,
      )
      this.notes = [...this.notes.filter((n) => n.label === 'Your move'), ...mine]
      this.changed()
    } catch {
      // Reported by broke().
    }
  }

  private finish() {
    const { result, plies } = this.game.state
    const cue = result!.winner === null ? 'draw' : result!.winner === this.you ? 'win' : 'lose'
    this.hint = null
    const text = [this.say(cue)]
    const mine = plies.map((p, i) => [p, i] as const).filter(([p]) => p.color === this.you)
    const checked = mine.flatMap(([, i]) => this.judged.get(i) ?? [])
    const worst = checked.reduce<Judged | null>((w, j) => (j.loss > (w?.loss ?? 0) ? j : w), null)
    if (worst && worst.loss >= 10) {
      const [, side, , , , full] = worst.fen.split(' ')
      const best = new Chess(worst.fen).move({ from: worst.before.best.move.slice(0, 2), to: worst.before.best.move.slice(2, 4), promotion: worst.before.best.move[4] })
      text.push(`The move to learn from is ${full}${side === 'w' ? '.' : '...'} ${worst.san}. ${whyBad(worst, true)} ${best.san} was better.`)
    } else if (checked.length === mine.length && mine.length >= 10) text.push('I checked every move you made and found no big mistakes.')
    this.notes = [{ tone: 'plain', text: text.join(' '), from: 'little' }]
  }

  dispose() {
    this.closed = true
    this.unsubscribe()
    this.engine?.dispose()
  }
}
