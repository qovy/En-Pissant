import { other, type Color } from './types'

/** All values are milliseconds. Pure functions: the current time is always passed in. */
export interface ClockState {
  w: number
  b: number
  running: Color | null
  /** When the running side's clock was last (re)started. */
  since: number
}

export const newClock = (baseMs: number): ClockState => ({ w: baseMs, b: baseMs, running: null, since: 0 })

export function remaining(c: ClockState, side: Color, now: number): number {
  // Math.max guards against the device clock being moved backwards mid-game.
  const spent = c.running === side ? Math.max(0, now - c.since) : 0
  return Math.max(0, c[side] - spent)
}

export const startClock = (c: ClockState, side: Color, now: number): ClockState => ({
  ...stopClock(c, now),
  running: side,
  since: now,
})

export const stopClock = (c: ClockState, now: number): ClockState => ({
  w: remaining(c, 'w', now),
  b: remaining(c, 'b', now),
  running: null,
  since: now,
})

/** `side` has just moved: stop their clock, add the increment, start the opponent's. */
export function pressClock(c: ClockState, side: Color, incrementMs: number, now: number): ClockState {
  const stopped = stopClock(c, now)
  return { ...stopped, [side]: stopped[side] + incrementMs, running: other(side), since: now }
}

export const flagged = (c: ClockState, now: number): Color | null =>
  c.running && remaining(c, c.running, now) <= 0 ? c.running : null

/** 1:05:09, 4:07, and 0:09.4 under twenty seconds. */
export function formatClock(ms: number): string {
  if (ms > 0 && ms < 20_000) {
    const tenths = Math.floor(ms / 100)
    return `0:${String(Math.floor(tenths / 10)).padStart(2, '0')}.${tenths % 10}`
  }
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}
