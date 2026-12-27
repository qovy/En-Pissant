import type { PieceSymbol } from '../core/types'
import { brightness, darker, lighter, mix, type Hex } from './colour'
import { wobble } from './wobble'
import { origami, pixels, type Family } from './shapes'

export interface Palette {
  fill: Hex
  shade: Hex
  line: Hex
  detail: Hex
}

/** A whole palette from one colour, for people who choose their own. */
export function paletteOf(c: Hex): Palette {
  const light = brightness(c) > 0.2
  return { fill: c, shade: light ? darker(mix(c, '#8a6a30', 0.12), 0.16) : darker(c, 0.38), line: darker(c, light ? 0.84 : 0.76), detail: light ? darker(c, 0.8) : lighter(c, 0.78) }
}

export type Painter = (type: PieceSymbol, c: Palette) => string

const svg = (inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${inside}</svg>`
const path = (d: string, attrs: string) => `<path d="${d}" ${attrs}/>`

function parts(family: Family, type: PieceSymbol) {
  const shape = family[type]
  const body = shape.body.map((b) => (typeof b === 'string' ? { d: b, tone: 'fill' as const } : { d: b[0], tone: b[1] }))
  const all = body.map((b) => b.d).join(' ')
  const clip = `<clipPath id="c">${body.map((b) => `<path d="${b.d}"/>`).join('')}</clipPath>`
  const dots = (colour: string) => (shape.dots ?? []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}"/>`).join('')
  const lines = (colour: string, w: number, more = '') =>
    shape.lines ? path(shape.lines, `fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}`) : ''
  return { body, all, clip, dots, lines }
}

const gradient = (id: string, stops: [number, string, number?][], dir = 'x1="0" y1="0" x2="1" y2="0"') =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${dir}>${stops.map(([at, c, o]) => `<stop offset="${at}" stop-color="${c}"${o === undefined ? '' : ` stop-opacity="${o}"`}/>`).join('')}</linearGradient>`
const ACROSS = 'x1="20" y1="0" x2="80" y2="0"'
const DOWN = 'x1="0" y1="8" x2="0" y2="92"'

/** Always the same "random" numbers, so a piece looks the same every time. */
export function seeded(n: number) {
  return () => {
    n = (n * 16807) % 2147483647
    return n / 2147483647
  }
}
const seedOf = (type: PieceSymbol) => type.charCodeAt(0) * 7919

/** Ink outlines with a soft shadow on the right. The house style. */
export const ink = (f: Family, edge = 7, thin = 2.5, line = 3): Painter => (t, c) => {
  const p = parts(f, t)
  return svg(
    `<defs>${p.clip}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="${edge}" stroke-linejoin="round"`)}${p.body
      .map((b) => path(b.d, `fill="${c[b.tone]}" stroke="${c.line}" stroke-width="${thin}" stroke-linejoin="round"`))
      .join('')}<g clip-path="url(#c)">${path('M57 0 H100 V100 H57 C64 80 64 30 57 0 Z', `fill="${c.shade}" opacity=".75"`)}</g>${p.lines(c.detail, line)}${p.dots(c.detail)}`,
  )
}

/** No inner outlines, one crisp shadow half. */
export const flat = (f: Family, line = 4): Painter => (t, c) => {
  const p = parts(f, t)
  return svg(
    `<defs>${p.clip}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="4.5" stroke-linejoin="round"`)}${p.body
      .map((b) => path(b.d, `fill="${c[b.tone]}"`))
      .join('')}<g clip-path="url(#c)">${path('M50 0 H100 V100 H50 Z', `fill="${c.shade}" opacity=".85"`)}</g>${p.lines(c.detail, line)}${p.dots(c.detail)}`,
  )
}

/** Rounded and lit from the upper left. */
export const soft = (f: Family, shine = 0.6): Painter => (t, c) => {
  const p = parts(f, t)
  return svg(
    `<defs>${p.clip}${gradient('g', [[0, mix(c.fill, c.shade, 0.35)], [0.3, lighter(c.fill, 0.35)], [0.62, c.fill], [1, darker(c.shade, 0.12)]], ACROSS)}${gradient('v', [[0, '#ffffff', shine * 0.5], [0.45, '#ffffff', 0], [1, c.line, 0.35]], DOWN)}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="5" stroke-linejoin="round"`)}${p.body
      .map((b) => path(b.d, `fill="${b.tone === 'fill' ? 'url(#g)' : c[b.tone]}" stroke="${c.line}" stroke-opacity=".55" stroke-width="1.6" stroke-linejoin="round"`))
      .join('')}${path(p.all, 'fill="url(#v)"')}${p.lines(c.detail, 2.8)}${p.dots(c.detail)}`,
  )
}

/** Broad planes of light and shade, with one bright edge at the top left. The house style. */
export const sculpt = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  return svg(
    `<defs>${gradient('g', [[0, lighter(c.fill, 0.22)], [0.45, c.fill], [1, mix(c.fill, c.shade, 0.55)]], DOWN)}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="6" stroke-linejoin="round"`)}${p.body
      .map((b, i) => {
        const id = `p${i}`
        return `<clipPath id="${id}"><path d="${b.d}"/></clipPath><g clip-path="url(#${id})">${path(b.d, `fill="${b.tone === 'fill' ? c.shade : darker(c.shade, 0.12)}"`)}${path(b.d, `fill="${b.tone === 'fill' ? 'url(#g)' : c.shade}" transform="translate(-6 -2.4)"`)}${path(b.d, `fill="none" stroke="#fff" stroke-opacity="${b.tone === 'fill' ? 0.34 : 0}" stroke-width="2.6"`)}</g>${path(b.d, `fill="none" stroke="${c.line}" stroke-width="2.2" stroke-linejoin="round"`)}`
      })
      .join('')}${p.lines(c.detail, 5)}${p.dots(c.detail)}`,
  )
}

/** The same box, looked at from a little nearer. */
const closer = (inside: string) => svg(inside).replace('0 0 100 100', '3 2.6 94 94')
/** Turned and polished: light rolls round every part, and only a hairline marks the edge. */
export const turnedWood = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  const dark = brightness(c.fill) < 0.2
  const round = gradient('g', [[0, mix(c.fill, c.shade, 0.7)], [0.2, lighter(c.fill, dark ? 0.2 : 0.5)], [0.46, c.fill], [0.8, mix(c.fill, c.shade, 0.75)], [1, c.shade]], ACROSS)
  const fall = gradient('v', [[0, '#ffffff', dark ? 0.12 : 0.25], [0.4, '#ffffff', 0], [1, '#000000', dark ? 0.22 : 0.1]], DOWN)
  return closer(
    `<defs>${round}${fall}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="2.4" stroke-linejoin="round"`)}${p.body
      .map((b) => path(b.d, `fill="${b.tone === 'fill' ? 'url(#g)' : c[b.tone]}" stroke="${c.line}" stroke-opacity=".5" stroke-width=".8" stroke-linejoin="round"`))
      .join('')}${path(p.all, 'fill="url(#v)"')}${p.lines(c.detail, 1.4, ' opacity=".75"')}${p.dots(c.detail)}`,
  )
}

/** Thick and glossy, like a button pressed out of plastic. */
export const chunky = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  return svg(
    `<defs>${p.clip}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="7.5" stroke-linejoin="round"`)}<g transform="translate(0 4.5)">${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="7.5" stroke-linejoin="round"`)}</g><g transform="translate(0 3)">${path(p.all, `fill="${c.shade}" stroke="${c.shade}" stroke-width="4" stroke-linejoin="round"`)}</g>${path(p.all, `fill="${c.fill}" stroke="${c.fill}" stroke-width="2.5" stroke-linejoin="round"`)}${p.body
      .filter((b) => b.tone !== 'fill')
      .map((b) => path(b.d, `fill="${c[b.tone]}"`))
      .join('')}<g clip-path="url(#c)"><ellipse cx="36" cy="30" rx="9" ry="20" transform="rotate(24 36 30)" fill="#fff" opacity=".5"/></g>${p.lines(c.detail, 3.4)}${p.dots(c.detail)}`,
  )
}

/** Glowing tubes. `fill` is the colour of the light. */
export const neon = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  const glow = (w: number, o: number) => path(p.all, `fill="none" stroke="${c.fill}" stroke-width="${w}" stroke-opacity="${o}" stroke-linejoin="round"`)
  return svg(
    `${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="9" stroke-linejoin="round" stroke-opacity=".85"`)}${glow(13, 0.14)}${glow(8.5, 0.26)}${p.body
      .map((b) => path(b.d, `fill="${c.shade}" stroke="${c.fill}" stroke-width="3.6" stroke-linejoin="round"`))
      .join('')}${path(p.all, `fill="none" stroke="#ffffff" stroke-opacity=".8" stroke-width="1.1" stroke-linejoin="round"`)}${p.lines(c.detail, 3.2)}${p.dots(c.detail)}`,
  )
}

/** Long wavy lines along the wood. */
export const wood = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  const r = seeded(seedOf(t))
  let grain = ''
  for (let x = 14; x < 90; x += 3.4 + r() * 3.4) {
    const bend = (r() - 0.5) * 9
    grain += `M${x.toFixed(1)} 0 C${(x + bend).toFixed(1)} 30 ${(x - bend).toFixed(1)} 62 ${(x + bend * 0.6).toFixed(1)} 100 `
  }
  return svg(
    `<defs>${p.clip}${gradient('g', [[0, c.shade], [0.35, lighter(c.fill, 0.12)], [0.7, c.fill], [1, darker(c.shade, 0.2)]], ACROSS)}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="5.5" stroke-linejoin="round"`)}${p.body
      .map((b) => path(b.d, `fill="${b.tone === 'fill' ? 'url(#g)' : c[b.tone]}"`))
      .join('')}<g clip-path="url(#c)">${path(grain, `fill="none" stroke="${c.line}" stroke-opacity=".3" stroke-width="1.3"`)}</g>${p.body.map((b) => path(b.d, `fill="none" stroke="${c.line}" stroke-width="1.9" stroke-linejoin="round"`)).join('')}${p.lines(c.detail, 2.8)}${p.dots(c.detail)}`,
  )
}

/** See-through, with bright edges. */
export const glass = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  return svg(
    `<defs>${p.clip}${gradient('g', [[0, lighter(c.fill, 0.55), 0.92], [0.45, c.fill, 0.74], [1, c.shade, 0.9]], 'x1="25" y1="10" x2="75" y2="92"')}</defs>${path(p.all, `fill="${c.line}" fill-opacity=".25" stroke="${c.line}" stroke-width="7" stroke-linejoin="round"`)}${p.body
      .map((b) => path(b.d, `fill="${b.tone === 'detail' ? c.detail : 'url(#g)'}" stroke="${lighter(c.fill, 0.7)}" stroke-width="1.7" stroke-linejoin="round"`))
      .join('')}<g clip-path="url(#c)">${path('M22 0 H37 L47 100 H34 Z', 'fill="#fff" opacity=".4"')}${path('M42 0 H46 L55 100 H51 Z', 'fill="#fff" opacity=".3"')}</g>${p.lines(c.detail, 3)}${p.dots(c.detail)}`,
  )
}

/** Polished metal with hard reflections. */
export const metal = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  const hi = lighter(c.fill, 0.65)
  return svg(
    `<defs>${gradient('g', [[0, c.shade], [0.18, c.fill], [0.3, hi], [0.42, c.fill], [0.62, c.shade], [0.8, c.fill], [0.9, hi], [1, c.shade]], 'x1="18" y1="20" x2="82" y2="44"')}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="5.5" stroke-linejoin="round"`)}${p.body
      .map((b) => path(b.d, `fill="${b.tone === 'fill' ? 'url(#g)' : c[b.tone]}" stroke="${c.line}" stroke-width="1.8" stroke-linejoin="round"`))
      .join('')}${p.lines(c.detail, 2.8)}${p.dots(c.detail)}`,
  )
}

/** Polished stone with veins. */
export const marble = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  const r = seeded(seedOf(t) + 5)
  const vein = () => {
    let x = r() * 100
    let y = 0
    let d = `M${x.toFixed(1)} 0`
    while (y < 100) {
      x += (r() - 0.62) * 26
      y += 8 + r() * 15
      d += ` L${x.toFixed(1)} ${y.toFixed(1)}`
    }
    return d
  }
  return svg(
    `<defs>${p.clip}${gradient('g', [[0, mix(c.fill, c.shade, 0.3)], [0.35, lighter(c.fill, 0.3)], [1, c.shade]], ACROSS)}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="5.5" stroke-linejoin="round"`)}${p.body
      .map((b) => path(b.d, `fill="${b.tone === 'fill' ? 'url(#g)' : c[b.tone]}" stroke="${c.line}" stroke-width="1.6" stroke-linejoin="round"`))
      .join('')}<g clip-path="url(#c)" fill="none" stroke="${c.detail}" stroke-linejoin="round">${path(vein() + vein(), 'stroke-width="1.7" stroke-opacity=".42"')}${path(vein() + vein() + vein(), 'stroke-width=".8" stroke-opacity=".45"')}</g>${p.lines(c.detail, 2.8)}${p.dots(c.detail)}`,
  )
}

/** Drawn by a slightly shaky hand, with hatching for the shadow. */
export const sketch = (f: Family, amount = 1.5, hatch = true): Painter => (t, c) => {
  const p = parts(f, t)
  const seed = seedOf(t)
  const shaky = p.body.map((b) => ({ ...b, d: wobble(b.d, amount, seed) }))
  const all = shaky.map((b) => b.d).join(' ')
  let hatching = ''
  for (let y = -10; y < 130; y += 6.5) hatching += `M52 ${y + 30} L104 ${y - 12} `
  return svg(
    `<defs><clipPath id="c">${shaky.map((b) => `<path d="${b.d}"/>`).join('')}</clipPath></defs>${path(all, `fill="${c.fill}" stroke="${c.fill}" stroke-width="6" stroke-linejoin="round"`)}${
      hatch ? `<g clip-path="url(#c)">${path(wobble(hatching, 1, seed), `stroke="${c.shade}" stroke-width="2.6" fill="none"`)}</g>` : ''
    }${shaky.map((b) => path(b.d, `fill="${b.tone === 'fill' ? 'none' : c[b.tone]}" stroke="${c.line}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`)).join('')}${path(wobble(p.all, amount * 1.3, seed + 40), `fill="none" stroke="${c.line}" stroke-opacity=".5" stroke-width="1.3" stroke-linejoin="round"`)}${p.lines(c.detail, 3)}${p.dots(c.detail)}`,
  )
}

/** Cut out with a white rim, like something to stick on a laptop. */
export const sticker = (f: Family, rim = '#ffffff'): Painter => (t, c) => {
  const p = parts(f, t)
  return svg(
    `<defs>${p.clip}</defs><g transform="translate(1.5 2.5)">${path(p.all, `fill="#000" fill-opacity=".35" stroke="#000" stroke-opacity=".35" stroke-width="12" stroke-linejoin="round"`)}</g>${path(p.all, `fill="${rim}" stroke="${rim}" stroke-width="12" stroke-linejoin="round"`)}${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="4.5" stroke-linejoin="round"`)}${p.body
      .map((b) => path(b.d, `fill="${c[b.tone]}" stroke="${c.line}" stroke-width="2.4" stroke-linejoin="round"`))
      .join('')}<g clip-path="url(#c)">${path('M60 0 H100 V100 H60 Z', `fill="${c.shade}" opacity=".8"`)}</g>${p.lines(c.detail, 3)}${p.dots(c.detail)}`,
  )
}

/** Cloth with a dashed seam. */
export const stitched = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  let weave = ''
  for (let i = -100; i < 100; i += 5) weave += `M${i} 0 L${i + 100} 100 M${i + 100} 0 L${i} 100 `
  return svg(
    `<defs>${p.clip}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="7" stroke-linejoin="round"`)}${p.body.map((b) => path(b.d, `fill="${c[b.tone]}" stroke="${c.line}" stroke-width="1.8" stroke-linejoin="round"`)).join('')}<g clip-path="url(#c)">${path(weave, `stroke="${c.shade}" stroke-width="1.1" stroke-opacity=".8"`)}${p.body.map((b) => path(b.d, `fill="none" stroke="${c.detail}" stroke-width="5.5" stroke-dasharray="4 3.6" stroke-opacity=".7"`)).join('')}</g>${p.body.map((b) => path(b.d, `fill="none" stroke="${c.line}" stroke-width="2.2" stroke-linejoin="round"`)).join('')}${p.lines(c.detail, 2.6)}${p.dots(c.detail)}`,
  )
}

/** Sugar stripes. */
export const striped = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  let bands = ''
  for (let y = -60; y < 110; y += 19) bands += `M0 ${y + 40} L100 ${y} V${y + 9} L0 ${y + 49} Z `
  return svg(
    `<defs>${p.clip}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="7" stroke-linejoin="round"`)}${path(p.all, `fill="${c.fill}"`)}<g clip-path="url(#c)">${path(bands, `fill="${c.shade}"`)}<ellipse cx="38" cy="34" rx="5" ry="22" transform="rotate(16 38 34)" fill="#fff" opacity=".55"/></g>${p.body.map((b) => path(b.d, `fill="${b.tone === 'fill' ? 'none' : c[b.tone]}" stroke="${c.line}" stroke-width="2.4" stroke-linejoin="round"`)).join('')}${p.lines(c.line, 3)}${p.dots(c.line)}`,
  )
}

/** Liquid gold: bright, wet and full of bubbles. */
export const liquid = (f: Family): Painter => (t, c) => {
  const p = parts(f, t)
  const r = seeded(seedOf(t) + 11)
  let bubbles = ''
  for (let i = 0; i < 16; i++) {
    const [x, y, s] = [22 + r() * 56, 34 + r() * 56, 1.4 + r() * 2.6]
    bubbles += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" fill="${lighter(c.fill, 0.6)}" fill-opacity=".45" stroke="#fff" stroke-opacity=".7" stroke-width=".7"/>`
  }
  return svg(
    `<defs>${p.clip}${gradient('g', [[0, lighter(c.fill, 0.55)], [0.4, c.fill], [1, c.shade]], DOWN)}</defs>${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="6" stroke-linejoin="round"`)}${path(p.all, 'fill="url(#g)"')}${p.body.filter((b) => b.tone !== 'fill').map((b) => path(b.d, `fill="${c[b.tone]}"`)).join('')}<g clip-path="url(#c)">${bubbles}${path(p.all, 'fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" transform="translate(3 3)"')}</g>${p.body.map((b) => path(b.d, `fill="none" stroke="${c.line}" stroke-width="1.8" stroke-linejoin="round"`)).join('')}${p.lines(c.detail, 3)}${p.dots(c.detail)}`,
  )
}

/** Only an outline, like chalk or a pen. */
export const outline = (f: Family, w = 5): Painter => (t, c) => {
  const p = parts(f, t)
  return svg(
    `${path(p.all, `fill="${c.line}" stroke="${c.line}" stroke-width="${w + 6}" stroke-linejoin="round"`)}${path(p.all, `fill="${c.fill}" stroke="${c.fill}" stroke-width="${w}" stroke-linejoin="round"`)}${p.body
      .map((b) => path(b.d, `fill="${b.tone === 'detail' ? c.fill : c.shade}" stroke="${c.fill}" stroke-width="1.2" stroke-linejoin="round"`))
      .join('')}${p.lines(c.fill, w * 0.8)}${p.dots(c.fill)}`,
  )
}

/** The usual look with a pair of eyes. */
export const faces = (f: Family, at: Record<PieceSymbol, [number, number]>): Painter => {
  const base = ink(f)
  return (t, c) => {
    const [x, y] = at[t]
    const eye = (dx: number) =>
      `<circle cx="${x + dx}" cy="${y}" r="6.6" fill="#fff" stroke="${c.line}" stroke-width="2"/><circle cx="${x + dx + 1}" cy="${y + 1}" r="3.1" fill="#1a1208"/><circle cx="${x + dx + 2}" cy="${y - 0.4}" r="1" fill="#fff"/>`
    return base(t, c).replace('</svg>', `${eye(-7)}${eye(7)}<path d="M${x - 4.5} ${y + 11} Q${x} ${y + 15.5} ${x + 4.5} ${y + 11}" fill="none" stroke="${c.detail}" stroke-width="2.6" stroke-linecap="round"/></svg>`)
  }
}

/** Folded paper, or panes of coloured glass when `lead` is given. */
export const folded = (lead?: number): Painter => (t, c) => {
  const tones = [lighter(c.fill, 0.25), c.fill, mix(c.fill, c.shade, 0.6), c.shade]
  const d = (pts: string) => `M${pts.split(' ').map((n, i) => (i % 2 ? `${n} ` : i ? `L${n} ` : `${n} `)).join('')}Z`
  const all = origami[t].map(([p]) => d(p)).join(' ')
  return svg(
    `${path(all, `fill="${c.line}" stroke="${c.line}" stroke-width="${lead ? 8 : 5}" stroke-linejoin="round"`)}${origami[t]
      .map(([p, tone]) => path(d(p), `fill="${tones[tone]}" stroke="${lead ? c.line : tones[tone]}" stroke-width="${lead ?? 0.6}" stroke-linejoin="round"`))
      .join('')}${t === 'b' ? path('M57 30 L47 44', `stroke="${c.line}" stroke-width="3.4" stroke-linecap="round"`) : t === 'n' ? `<circle cx="41" cy="36" r="3.4" fill="${c.line}"/>` : ''}`,
  )
}

/** Big square pixels. */
export const pixel: Painter = (t, c) => {
  const size = 17
  const rows = pixels[t]
  const at = (x: number, y: number) => rows[y]?.[x] ?? ' '
  const paths: Record<string, string> = { o: '', s: '', d: '', e: '' }
  for (let y = -1; y < size; y++)
    for (let x = -1; x < size; x++) {
      const v = at(x, y)
      const near = v === ' ' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => at(x + i, y + j) !== ' ')
      // The two pixels nearest the right edge lie in the shadow.
      const kind = near ? 'e' : v === 'o' && (at(x + 1, y) === ' ' || at(x + 2, y) === ' ') ? 's' : v
      if (kind !== ' ') paths[kind] += `M${x + 1} ${y + 1}h1v1h-1z`
    }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 17 17" shape-rendering="crispEdges"><path d="${paths.e}" fill="${c.line}"/><path d="${paths.o}" fill="${c.fill}"/><path d="${paths.s}" fill="${c.shade}"/><path d="${paths.d}" fill="${c.detail}"/></svg>`
}
