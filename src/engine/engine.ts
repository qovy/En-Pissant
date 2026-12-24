import embedded from 'virtual:stockfish'
import type { MoveInput, PromotionPiece, Square } from '../core/types'

export interface SearchRequest {
  startFen: string
  /** Moves since startFen, in e2e4 form. The engine needs them to see repetitions. */
  moves: string[]
  moveTimeMs: number
  /** Strength cap (1320 to 3190). Leave out for full strength. */
  elo?: number
}

export interface SearchResult {
  move: MoveInput | null
  /** Centipawns from the point of view of the side to move. A forced mate counts as ±10,000. */
  score: number
}

const LOAD_TIMEOUT = 30_000

function spawn(): Worker {
  if (embedded) {
    // A page opened straight from disk may not download anything, not even from itself. So the engine
    // gets a stand-in for fetch that hands it the bytes it already came with.
    const prelude = `self.fetch = async () => new Response(
      Uint8Array.from(atob("${embedded.wasm}"), (c) => c.charCodeAt(0)),
      { headers: { "Content-Type": "application/wasm" } });\n`
    const url = URL.createObjectURL(new Blob([prelude, embedded.js], { type: 'text/javascript' }))
    return new Worker(`${url}#stockfish.wasm`)
  }
  const dir = new URL('engine/', document.baseURI)
  const wasm = new URL('stockfish.wasm', dir).href
  return new Worker(`${new URL('stockfish.js', dir).href}#${encodeURIComponent(wasm)}`)
}

/** Talks to Stockfish over UCI. It runs in a worker, so thinking never blocks the screen. */
export class Engine {
  private worker: Worker
  private waiters: { until: (line: string) => boolean; done: (line: string) => void }[] = []
  private fail: (e: Error) => void = () => {}
  private broken: Promise<never>
  private ready: Promise<unknown>
  private queue: Promise<unknown> = Promise.resolve()
  private score = 0

  constructor() {
    this.broken = new Promise<never>((_, reject) => (this.fail = reject))
    this.broken.catch(() => {})
    this.worker = spawn()
    this.worker.onerror = () => this.fail(new Error('The chess engine could not start.'))
    this.worker.onmessage = (e) => this.read(String(e.data))
    const timer = setTimeout(() => this.fail(new Error('The chess engine took too long to load.')), LOAD_TIMEOUT)
    this.ready = this.ask('uci', (l) => l === 'uciok').finally(() => clearTimeout(timer))
    this.ready.catch(() => {})
  }

  private read(line: string) {
    const m = / score (cp|mate) (-?\d+)/.exec(line)
    if (m && !/ (upper|lower)bound/.test(line)) {
      const n = Number(m[2])
      this.score = m[1] === 'cp' ? n : n > 0 ? 10_000 : -10_000
    }
    const i = this.waiters.findIndex((w) => w.until(line))
    if (i >= 0) this.waiters.splice(i, 1)[0].done(line)
  }

  private ask(command: string, until: (line: string) => boolean): Promise<string> {
    const reply = new Promise<string>((done) => this.waiters.push({ until, done }))
    this.worker.postMessage(command)
    return Promise.race([reply, this.broken])
  }

  /** Searches run one after another. */
  search(req: SearchRequest): Promise<SearchResult> {
    const run = async () => {
      await this.ready
      this.worker.postMessage(`setoption name UCI_LimitStrength value ${req.elo !== undefined}`)
      if (req.elo !== undefined) this.worker.postMessage(`setoption name UCI_Elo value ${req.elo}`)
      await this.ask('isready', (l) => l === 'readyok')
      this.worker.postMessage(`position fen ${req.startFen}${req.moves.length ? ` moves ${req.moves.join(' ')}` : ''}`)
      this.score = 0
      const line = await this.ask(`go movetime ${req.moveTimeMs}`, (l) => l.startsWith('bestmove'))
      const uci = line.split(' ')[1]
      const move: MoveInput | null = /^[a-h][1-8][a-h][1-8]/.test(uci)
        ? {
            from: uci.slice(0, 2) as Square,
            to: uci.slice(2, 4) as Square,
            promotion: (uci[4] || undefined) as PromotionPiece | undefined,
          }
        : null
      return { move, score: this.score }
    }
    const next = this.queue.then(run, run)
    this.queue = next.catch(() => {})
    return next
  }

  /** Ends the current search early. Its promise still resolves, with the best move so far. */
  stop() {
    this.worker.postMessage('stop')
  }

  dispose() {
    this.fail(new Error('Engine closed'))
    this.worker.terminate()
  }
}
