import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { avatarSvg, BACKDROPS, BODIES, COLOURS, EXTRAS, EYES, HATS, MOUTHS } from '../src/bots/avatarParts'
import { EVENTS } from '../src/bots/lines'
import { bookMove, memory, OPENINGS, openingById } from '../src/bots/openings'
import { ROSTER } from '../src/bots/roster'
import { ELO_MAX, ELO_MIN, STYLES } from '../src/bots/types'
import { DEFAULT_POSITION } from '../src/core/rules'

describe('roster', () => {
  it('has at least 25 different bots across the whole range', () => {
    expect(ROSTER.length).toBeGreaterThanOrEqual(25)
    for (const of of [(b: (typeof ROSTER)[0]) => b.id, (b: (typeof ROSTER)[0]) => b.name, (b: (typeof ROSTER)[0]) => avatarSvg(b.avatar)])
      expect(new Set(ROSTER.map(of)).size).toBe(ROSTER.length)
    expect(ROSTER[0].elo).toBe(ELO_MIN)
    expect(ROSTER.at(-1)!.elo).toBe(ELO_MAX)
    expect(new Set(ROSTER.map((b) => b.style))).toEqual(new Set(STYLES))
  })
  it.each(ROSTER.map((b) => [b.name, b] as const))('%s is complete', (_, b) => {
    for (const e of EVENTS) {
      expect(b.lines[e]?.length, e).toBeGreaterThan(0)
      for (const l of b.lines[e]) {
        expect(l.length, l).toBeGreaterThan(1)
        // Longer lines do not fit the speech bubble on a small phone.
        expect(l.length, l).toBeLessThanOrEqual(56)
      }
    }
    expect(b.about.length).toBeGreaterThan(30)
    expect(b.openings.map((o) => openingById(o)?.side).sort()).toEqual(expect.arrayContaining(['b', 'w']))
    const a = b.avatar
    expect(a.body in BODIES && a.eyes in EYES && a.mouth in MOUTHS && a.hat in HATS && a.extra in EXTRAS).toBe(true)
    expect(COLOURS).toContain(a.colour)
    expect(BACKDROPS).toContain(a.backdrop)
  })
  it('no two bots share a line', () => {
    const all = ROSTER.flatMap((b) => EVENTS.flatMap((e) => b.lines[e]))
    expect(all.filter((l, i) => all.indexOf(l) !== i && l.length > 12)).toEqual([])
  })
})

describe('openings', () => {
  it.each(OPENINGS.map((o) => [o.name, o] as const))('%s: every move is legal', (_, o) => {
    for (const line of o.lines) {
      const chess = new Chess()
      for (const san of line.split(' ')) expect(() => chess.move(san), `${san} in ${line}`).not.toThrow()
    }
  })
  it('plays favourites, matches other move orders, and stops when memory runs out', () => {
    expect(bookMove(['italian'], DEFAULT_POSITION, 0, 1000, () => 0)).toBe('e2e4')
    expect(bookMove(['french'], DEFAULT_POSITION, 0, 1000, () => 0)).toBeNull()
    const chess = new Chess()
    for (const m of ['e4', 'Nc6', 'Nf3', 'e5']) chess.move(m)
    expect(bookMove(['italian'], chess.fen(), 4, 1000, () => 0)).toBe('f1c4')
    expect(bookMove(['italian'], chess.fen(), 4, 200, () => 0)).toBeNull()
    expect(memory(3200)).toBeGreaterThan(memory(800))
  })
})
