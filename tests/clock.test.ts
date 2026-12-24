import { describe, expect, it } from 'vitest'
import { flagged, formatClock, newClock, pressClock, remaining, startClock, stopClock } from '../src/core/clock'
import { describe as label, speedOf } from '../src/core/timeControl'

describe('clock', () => {
  it('only runs for the side to move', () => {
    const c = startClock(newClock(60_000), 'w', 1000)
    expect(remaining(c, 'w', 11_000)).toBe(50_000)
    expect(remaining(c, 'b', 11_000)).toBe(60_000)
  })
  it('adds the increment after the time spent', () => {
    const c = pressClock(startClock(newClock(60_000), 'w', 0), 'w', 2000, 5000)
    expect(c.w).toBe(57_000)
    expect(c.running).toBe('b')
    expect(remaining(c, 'b', 8000)).toBe(57_000)
  })
  it('flags exactly at zero and never shows negative time', () => {
    const c = startClock(newClock(1000), 'b', 0)
    expect(flagged(c, 999)).toBeNull()
    expect(flagged(c, 1000)).toBe('b')
    expect(remaining(c, 'b', 99_999)).toBe(0)
  })
  it('does not gain time when the device clock goes backwards', () => {
    expect(remaining(startClock(newClock(1000), 'w', 5000), 'w', 0)).toBe(1000)
  })
  it('keeps the exact total over many moves', () => {
    let c = startClock(newClock(300_000), 'w', 0)
    let t = 0
    for (let i = 0; i < 100; i++) c = pressClock(c, i % 2 ? 'b' : 'w', 3000, (t += 1234))
    c = stopClock(c, t)
    expect(c.w).toBe(300_000 + 50 * (3000 - 1234))
    expect(c.b).toBe(c.w)
  })
  it('formats', () => {
    expect(formatClock(3_909_000)).toBe('1:05:09')
    expect(formatClock(247_000)).toBe('4:07')
    expect(formatClock(9_460)).toBe('0:09.4')
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(59_999)).toBe('1:00')
  })
})

describe('time controls', () => {
  it('groups by speed', () => {
    expect(speedOf({ baseSec: 60, incSec: 0 })).toBe('bullet')
    expect(speedOf({ baseSec: 120, incSec: 1 })).toBe('bullet')
    expect(speedOf({ baseSec: 180, incSec: 2 })).toBe('blitz')
    expect(speedOf({ baseSec: 600, incSec: 0 })).toBe('rapid')
    expect(speedOf({ baseSec: 1800, incSec: 0 })).toBe('classical')
    expect(speedOf(null)).toBe('untimed')
  })
  it('labels', () => {
    expect(label({ baseSec: 180, incSec: 2 })).toBe('3 + 2')
    expect(label({ baseSec: 600, incSec: 0 })).toBe('10 min')
    expect(label({ baseSec: 90, incSec: 0 })).toBe('1.5 min')
    expect(label({ baseSec: 30, incSec: 0 })).toBe('30 sec')
    expect(label({ baseSec: 30, incSec: 1 })).toBe('30s + 1')
  })
})
