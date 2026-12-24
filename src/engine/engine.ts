import type { Candidate } from '../bots/brain'

/** Anything that speaks UCI: a web worker in the app, a separate program in the tests. */
export interface UciPort {
  send(command: string): void
  listen(onLine: (line: string) => void, onError: () => void): void
  close(): void
}

export interface SearchRequest {
  startFen: string
  /** Moves since startFen, in e2e4 form. The engine needs them to see repetitions. */
  moves: string[]
  limit: { depth?: number; moveTimeMs?: number; nodes?: number }
  /** Forget earlier searches first, so the same question always gets the same answer. */
  fresh?: boolean
  /** How many different moves to score. */
  lines?: number
  /** Strength cap (1320 to 3190). Leave out for full strength. */
  elo?: number
  /** Called now and then with the best lines so far. */
  onUpdate?: (lines: Line[], depth: number) => void
  /** Asked when the search's turn comes. True skips it, because nobody is waiting for the answer any more. */
  stale?: () => boolean
}

export interface Line {
  move: string
  /** Same scale as SearchResult.score. */
  score: number
  /** The moves the engine expects, starting with `move`. */
  pv: string[]
}

export interface SearchResult {
  /** The engine's own choice, or null when there is no legal move. */
  move: string | null
  /** Best score, in centipawns from the side to move. A forced mate counts as about ±10,000. */
  score: number
  candidates: Candidate[]
  /** The best lines found, best first. */
  lines: Line[]
}

const LOAD_TIMEOUT = 30_000

export class Engine {
  private waiters: { until: (line: string) => boolean; done: (line: string) => void }[] = []
  private fail: (e: Error) => void = () => {}
  private broken: Promise<never>
  private ready: Promise<unknown>
  private queue: Promise<unknown> = Promise.resolve()
  private found = new Map<string, number[]>()
  private pvs = new Map<string, string[]>()
  private report: (() => void) | null = null

  constructor(private port: UciPort) {
    this.broken = new Promise<never>((_, reject) => (this.fail = reject))
    this.broken.catch(() => {})
    port.listen(
      (line) => this.read(line),
      () => this.fail(new Error('The chess engine could not start.')),
    )
    const timer = setTimeout(() => this.fail(new Error('The chess engine took too long to load.')), LOAD_TIMEOUT)
    this.ready = this.ask('uci', (l) => l === 'uciok').finally(() => clearTimeout(timer))
    this.ready.catch(() => {})
  }

  private read(line: string) {
    const m = /^info depth (\d+) .*? score (cp|mate) (-?\d+) (?!upper|lower).*? pv (\S+)(.*)/.exec(line)
    if (m) {
      const n = Number(m[3])
      const score = m[2] === 'cp' ? n : n > 0 ? 10_000 - n : -10_000 - n
      const scores = this.found.get(m[4]) ?? []
      // A move can be missing at some depth. Its last known score fills the gap.
      for (let d = scores.length; d < Number(m[1]) - 1; d++) scores[d] = scores[d - 1] ?? score
      scores[Number(m[1]) - 1] = score
      this.found.set(m[4], scores)
      this.pvs.set(m[4], [m[4], ...m[5].split(' ').filter(Boolean)])
      this.report?.()
    }
    const i = this.waiters.findIndex((w) => w.until(line))
    if (i >= 0) this.waiters.splice(i, 1)[0].done(line)
  }

  private ask(command: string, until: (line: string) => boolean): Promise<string> {
    const reply = new Promise<string>((done) => this.waiters.push({ until, done }))
    this.port.send(command)
    return Promise.race([reply, this.broken])
  }

  private collect(count: number, chosen?: string): Line[] {
    return [...this.found]
      .map(([move, scores]) => ({ move, score: scores.at(-1)!, pv: this.pvs.get(move)!, depth: scores.length }))
      // A move searched less deeply dropped out of the running, whatever its old score says.
      .sort((a, b) => Number(b.move === chosen) - Number(a.move === chosen) || b.depth - a.depth || b.score - a.score)
      .slice(0, count)
      .map(({ move, score, pv }) => ({ move, score, pv }))
  }

  /** Searches run one after another. */
  search(req: SearchRequest): Promise<SearchResult> {
    const run = async () => {
      await this.ready
      if (req.stale?.()) return { move: null, score: 0, candidates: [], lines: [] }
      this.port.send(`setoption name MultiPV value ${req.lines ?? 1}`)
      this.port.send(`setoption name UCI_LimitStrength value ${req.elo !== undefined}`)
      if (req.elo !== undefined) this.port.send(`setoption name UCI_Elo value ${req.elo}`)
      if (req.fresh) this.port.send('ucinewgame')
      await this.ask('isready', (l) => l === 'readyok')
      this.port.send(`position fen ${req.startFen}${req.moves.length ? ` moves ${req.moves.join(' ')}` : ''}`)
      this.found = new Map()
      this.pvs = new Map()
      const count = req.lines ?? 1
      let last = Date.now()
      this.report =
        req.onUpdate &&
        (() => {
          const depths = [...this.found.values()].map((s) => s.length)
          const depth = Math.max(...depths)
          // Wait until every line has reached the new depth, or they would jump about.
          if (Date.now() - last < 120 || depths.filter((d) => d === depth).length < Math.min(count, depths.length)) return
          last = Date.now()
          req.onUpdate!(this.collect(count), depth)
        }) || null
      const { depth, moveTimeMs, nodes } = req.limit
      const go = [depth && `depth ${depth}`, nodes && `nodes ${nodes}`, moveTimeMs && `movetime ${moveTimeMs}`].filter(Boolean).join(' ')
      const reply = await this.ask(`go ${go}`, (l) => l.startsWith('bestmove'))
      this.report = null
      const uci = reply.split(' ')[1]
      const candidates = [...this.found].map(([move, scores]) => ({ move, scores }))
      const deepest = Math.max(0, ...candidates.map((c) => c.scores.length))
      const finals = candidates.filter((c) => c.scores.length === deepest).map((c) => c.scores[deepest - 1])
      const lines = this.collect(count, uci)
      return {
        move: /^[a-h][1-8][a-h][1-8]/.test(uci) ? uci : null,
        score: finals.length ? Math.max(...finals) : 0,
        candidates,
        lines,
      }
    }
    const next = this.queue.then(run, run)
    this.queue = next.catch(() => {})
    return next
  }

  /** Ends the current search early. Its promise still resolves, with the best move so far. */
  stop() {
    this.port.send('stop')
  }

  dispose() {
    this.fail(new Error('Engine closed'))
    this.port.close()
  }
}
