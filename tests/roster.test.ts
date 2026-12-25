import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { CAST, portraitOf } from '../src/bots/cast'
import { AGES, avatarSvg, BACKDROPS, BEARDS, CLOTHES, EXTRAS, EYES, FACES, HAIR, HAIR_COLOURS, HATS, MOUTHS, NOSES, OUTFITS, SKINS } from '../src/bots/portrait'
import { COACHES } from '../src/coach/coaches'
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
  })
  it('no two bots share a line', () => {
    const all = ROSTER.flatMap((b) => EVENTS.flatMap((e) => b.lines[e]))
    expect(all.filter((l, i) => all.indexOf(l) !== i && l.length > 12)).toEqual([])
  })
})

describe('portraits', () => {
  const sets = { face: FACES, age: AGES, hair: HAIR, eyes: EYES, nose: NOSES, mouth: MOUTHS, beard: BEARDS, hat: HATS, outfit: OUTFITS, extra: EXTRAS } as const
  const sound = (svg: string) => {
    expect(svg).toMatch(/^<svg .*<\/svg>$/s)
    expect(svg).not.toMatch(/NaN|undefined|null|Infinity|\[object/)
    // Every colour or cut-out that is used is there.
    for (const [, id] of svg.matchAll(/url\(#(\w+)\)/g)) expect(svg).toContain(`id="${id}"`)
  }
  it('everybody has their own face', () => {
    expect([...CAST].sort()).toEqual([...ROSTER.map((b) => b.id), ...COACHES.map((c) => c.id), 'sparring'].sort())
    for (const id of CAST) {
      const a = portraitOf(id)
      for (const [k, set] of Object.entries(sets)) expect(Object.keys(set), `${id}: ${k}`).toContain(a[k as keyof typeof sets])
      sound(avatarSvg(a))
      sound(avatarSvg(a, true))
    }
  })
  it('every part can be drawn', () => {
    for (const [k, set] of Object.entries(sets)) for (const v of Object.keys(set)) sound(avatarSvg({ ...portraitOf('sparring'), [k]: v }))
    for (const [k, list] of Object.entries({ skin: SKINS, hairColour: HAIR_COLOURS, colour: CLOTHES, backdrop: BACKDROPS })) for (const v of list) sound(avatarSvg({ ...portraitOf('sparring'), [k]: v }))
  })
  it('nothing but plain colours gets into the picture', () => {
    expect(avatarSvg({ ...portraitOf('sparring'), skin: '"/><script>', face: 'constructor' as never })).not.toContain('script')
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
