import { useSyncExternalStore } from 'react'
import { importPgn } from '../core/pgn'
import { Engine } from '../engine/engine'
import { workerPort } from '../engine/port'
import { session } from '../game/session'
import { Review } from '../review/review'
import { getGames, type SavedGame } from '../storage/games'
import { digest, getDigests, updateDigests } from './digest'

/** Your own games that have not been looked at yet, newest first. */
export const unchecked = (games: SavedGame[]) => games.filter((g) => g.you && !getDigests()[g.id] && !skipped.has(g.id))
/** Games that could not be read. Not tried again until the app is reopened. */
const skipped = new Set<string>()

/** Keeps what matters of a finished review. What was already practised stays as it is. */
export function keepDigest(g: SavedGame, review: Review) {
  if (!g.you || getDigests()[g.id]) return
  const d = digest(review, g.you)
  if (!d) return void skipped.add(g.id)
  const have = new Set(getGames().map((x) => x.id))
  updateDigests((all) => ({ ...Object.fromEntries(Object.entries(all).filter(([id]) => have.has(id))), [g.id]: d }))
}

/** Goes through your games one after another, for as long as the app is open. */
class Checker {
  state: { running: boolean; done: number; total: number; part: number; broken: boolean } = { running: false, done: 0, total: 0, part: 0, broken: false }
  private review: Review | null = null
  private listeners = new Set<() => void>()

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }
  private set(change: Partial<Checker['state']>) {
    this.state = { ...this.state, ...change }
    this.listeners.forEach((fn) => fn())
  }

  start(most = Infinity) {
    if (this.state.running) return
    this.set({ running: true, done: 0, total: Math.min(most, unchecked(getGames()).length), part: 0, broken: false })
    this.next()
  }
  stop() {
    this.review?.dispose()
    this.review = null
    this.set({ running: false })
  }

  private next = () => {
    if (!this.state.running) return
    // The engine is busy enough while a bot thinks.
    if (session.game && !session.game.state.result && session.you) return void setTimeout(this.next, 3000)
    const g = unchecked(getGames())[0]
    if (!g || this.state.done >= this.state.total) return this.set({ running: false })
    let review: Review
    try {
      const game = importPgn(g.pgn)
      if (!game.moves.length) throw new Error()
      review = new Review(game, () => new Engine(workerPort()))
    } catch {
      skipped.add(g.id)
      this.set({ done: this.state.done + 1, part: 0 })
      return void setTimeout(this.next)
    }
    this.review = review
    const look = () => {
      if (this.review !== review) return
      if (review.status === 'working') return this.set({ part: review.progress })
      stop()
      this.review = null
      review.dispose()
      if (review.status === 'error') return this.set({ running: false, broken: true })
      keepDigest(g, review)
      this.set({ done: this.state.done + 1, part: 0 })
      setTimeout(this.next)
    }
    const stop = review.subscribe(look)
    // One kept from an earlier visit has nothing left to work on, but its opening may still be on the way.
    if (review.status !== 'working') void review.named.then(look)
  }
}

export const checker = new Checker()
export const useChecker = () => useSyncExternalStore(checker.subscribe, () => checker.state)
