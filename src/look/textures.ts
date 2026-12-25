import { brightness, darker, lighter, type Hex } from './colour'
import { seeded } from './render'

/** What a texture gets to draw one square, in a 100 by 100 box. Anything outside is cut off. */
interface Spot {
  x: number
  y: number
  dark: boolean
  /** A lighter and a darker version of the square's own colour. */
  hi: Hex
  lo: Hex
  r: () => number
}
type Texture = (s: Spot) => string

const n = (v: number) => v.toFixed(1).replace(/\.0$/, '')
const line = (d: string, colour: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}"${more}/>`
const fill = (d: string, colour: string, o = 1) => `<path d="${d}" fill="${colour}"${o < 1 ? ` opacity="${o}"` : ''}/>`
const dot = (x: number, y: number, r: number, colour: string, o = 1) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${colour}"${o < 1 ? ` opacity="${o}"` : ''}/>`
const times = (count: number, f: (i: number) => string) => Array.from({ length: count }, (_, i) => f(i)).join('')

/** Lines that cross the whole square, bending a little. */
const grain = (r: () => number, gap: number, bend: number) => {
  let d = ''
  for (let y = r() * gap; y < 100; y += gap * (0.5 + r())) {
    const b = (r() - 0.5) * bend
    d += `M0 ${n(y)}C30 ${n(y + b)} 65 ${n(y - b)} 100 ${n(y + b * 0.4)}`
  }
  return d
}

export const TEXTURES = {
  none: () => '',
  wood: ({ lo, hi, r }) => line(grain(r, 9, 12), lo, 1.6) + line(grain(r, 22, 8), hi, 2.4, ' opacity=".6"') + (r() < 0.14 ? `<ellipse cx="${n(20 + r() * 60)}" cy="${n(20 + r() * 60)}" rx="9" ry="4.5" fill="none" stroke="${lo}" stroke-width="2"/>` : ''),
  planks: ({ lo, hi, r }) => times(4, (i) => fill(`M0 ${i * 25}H100V${i * 25 + 25}H0Z`, r() < 0.5 ? lo : hi, 0.45 * r()) + line(`M0 ${i * 25}H100`, lo, 2.4)) + line(grain(r, 11, 5), lo, 1, ' opacity=".7"') + dot(6, 12 + 25 * Math.floor(r() * 4), 1.8, lo),
  marble: ({ lo, hi, r }) => {
    const vein = () => {
      let [x, y] = [r() * 100, -5]
      let d = `M${n(x)} ${y}`
      while (y < 105) d += `L${n((x += (r() - 0.6) * 38))} ${n((y += 8 + r() * 20))}`
      return d
    }
    return fill(`M0 ${n(r() * 60)}Q50 ${n(r() * 100)} 100 ${n(r() * 60)}V100H0Z`, hi, 0.4) + line(vein(), lo, 2, ' opacity=".8" stroke-linejoin="round"') + line(vein() + vein(), lo, 0.9, ' stroke-linejoin="round"')
  },
  metal: ({ lo, hi, r, dark }) => fill(dark ? 'M0 0H100L0 100Z' : 'M100 0V100H0Z', hi, 0.45) + line(times(16, () => `M0 ${n(r() * 100)}H100`), r() < 0.5 ? lo : hi, 0.8) + line('M2 98V2H98', hi, 3) + line('M98 2V98H2', lo, 3),
  bevel: ({ lo, hi }) => fill('M0 0H100L88 12H12V88L0 100Z', hi) + fill('M100 0V100H0L12 88H88V12Z', lo),
  glow: ({ hi, lo }) => fill('M0 0H100V100H0Z', lo, 0.6) + `<rect x="5" y="5" width="90" height="90" rx="9" fill="none" stroke="${hi}" stroke-width="7" opacity=".35"/><rect x="5" y="5" width="90" height="90" rx="9" fill="none" stroke="${hi}" stroke-width="2.4"/>`,
  circuit: ({ hi, r }) => {
    let d = ''
    let pads = ''
    for (let i = 0; i < 4; i++) {
      const [y, x, end] = [12 + i * 25, 18 + r() * 50, Math.min(94, Math.max(6, 12 + i * 25 + (r() < 0.5 ? -14 : 14)))]
      d += `M0 ${y}H${n(x)}L${n(x + 14)} ${n(end)}H${n(x + 22)}`
      pads += dot(x + 25, end, 4, hi)
    }
    return line(d, hi, 2.4) + pads
  },
  stars: ({ hi, r }) => times(9, () => dot(r() * 100, r() * 100, 0.7 + r() * 1.7, '#ffffff', 0.4 + r() * 0.6)) + (r() < 0.25 ? fill(`M${n(30 + r() * 40)} 20l3 12 12 3-12 3-3 12-3-12-12-3 12-3Z`, '#ffffff') : '') + (r() < 0.12 ? dot(60, 65, 14, hi, 0.7) : ''),
  leaves: ({ lo, hi, r }) =>
    times(5, () => {
      const at = `translate(${n(r() * 100)} ${n(r() * 100)}) rotate(${n(r() * 360)})`
      const c = r() < 0.5 ? lo : hi
      return `<g transform="${at}">${fill('M0 -19C14 -8 14 9 0 19C-14 9 -14 -8 0 -19Z', c)}${line('M0 -14V22', r() < 0.5 ? hi : lo, 1.5)}</g>`
    }),
  waves: ({ lo, hi, r }) => times(5, (i) => line(`M-20 ${n(i * 22 + r() * 5)}q15 -11 30 0t30 0t30 0t30 0t30 0`, i % 2 ? lo : hi, 3.2, ' stroke-linecap="round"')),
  bubbles: ({ hi, r }) => times(9, () => `<circle cx="${n(r() * 100)}" cy="${n(r() * 100)}" r="${n(2 + r() * 7)}" fill="${hi}" fill-opacity=".45" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.3"/>`),
  drips: ({ lo, hi, y, r }) => {
    // Runs down from the top edge of each square, as if the row above were wet.
    let d = 'M0 0'
    for (let x = 0; x < 100; x += 25) {
      const l = 14 + r() * (y ? 44 : 30)
      d += `V${n(8)}h4v${n(l)}a7 7 0 0 0 14 0v${n(-l)}q3.5 -5 7 0`
    }
    return fill(`${d}V0Z`, hi, 0.75) + times(3, () => dot(r() * 100, 40 + r() * 60, 1.6 + r() * 2, lo))
  },
  dots: ({ lo, hi, dark }) => times(16, (i) => dot(12.5 + (i % 4) * 25, 12.5 + Math.floor(i / 4) * 25, 5, dark ? hi : lo)),
  stripes: ({ lo, hi, dark }) => line(times(12, (i) => `M${i * 20 - 100} 100L${i * 20} 0`), dark ? hi : lo, 6),
  weave: ({ lo, hi }) => line(times(13, (i) => `M0 ${i * 8 + 2}H100`), lo, 2.4, ' stroke-dasharray="6 3"') + line(times(13, (i) => `M${i * 8 + 2} 0V100`), hi, 2.4, ' stroke-dasharray="3 6"'),
  bricks: ({ lo }) => line('M0 0H100M0 25H100M0 50H100M0 75H100M50 0V25M0 25V50M100 25V50M50 50V75M0 75V100M100 75V100', lo, 3.4),
  hex: ({ lo, hi, dark }) => line(times(4, (r) => times(4, (c) => `M${c * 34.6 + (r % 2 ? 17.3 : 0) - 8} ${r * 30 - 5}l17.3 10v20l-17.3 10l-17.3 -10v-20z`)), dark ? hi : lo, 2.4),
  pixels: ({ lo, hi, r }) => {
    const p: Record<string, string> = { [lo]: '', [hi]: '' }
    for (let i = 0; i < 64; i++) if (r() < 0.32) p[r() < 0.5 ? lo : hi] += `M${(i % 8) * 12.5} ${Math.floor(i / 8) * 12.5}h12.6v12.6h-12.6z`
    return fill(p[lo], lo, 0.6) + fill(p[hi], hi, 0.6)
  },
  scales: ({ lo, hi }) => times(5, (r) => times(5, (c) => `<circle cx="${c * 25 + (r % 2 ? 12.5 : 0)}" cy="${100 - r * 22}" r="14" fill="${(r + c) % 2 ? hi : lo}" fill-opacity=".35" stroke="${lo}" stroke-width="1.8"/>`)),
  paper: ({ lo, hi, r }) => times(16, () => line(`M${n(r() * 100)} ${n(r() * 100)}l${n((r() - 0.5) * 16)} ${n((r() - 0.5) * 16)}`, r() < 0.5 ? lo : hi, 1.2)) + line('M0 0H100V100H0Z', lo, 1.6, ' opacity=".6"'),
  camo: ({ lo, hi, r }) => times(4, () => fill(`M${n(r() * 90)} ${n(r() * 90)}q${n(18 + r() * 12)} -14 30 4t-6 26t-28 -2t4 -28Z`, r() < 0.5 ? lo : hi, 0.6)),
  sunset: ({ y, r }) => fill('M0 0H100V100H0Z', y < 4 ? '#ff5fa8' : '#5a2bd6', 0.1 + Math.abs(y - 3.5) * 0.07) + line(times(4, (i) => `M0 ${i * 25 + 12}H100`), '#ffffff', 1.4, ` opacity="${n(0.2 + r() * 0.2)}"`),
  cobble: ({ lo, hi, r }) => times(9, (i) => `<rect x="${(i % 3) * 33.3 + 2}" y="${Math.floor(i / 3) * 33.3 + 2}" width="${n(27 + r() * 4)}" height="${n(27 + r() * 4)}" rx="9" fill="${r() < 0.5 ? hi : lo}" fill-opacity="${n(0.2 + r() * 0.5)}" stroke="${lo}" stroke-width="2"/>`),
} satisfies Record<string, Texture>

export type TextureId = keyof typeof TEXTURES
export const TEXTURE_NAMES: Record<TextureId, string> = {
  none: 'Plain', wood: 'Wood grain', planks: 'Planks', marble: 'Marble', metal: 'Brushed metal', bevel: 'Raised', glow: 'Neon tubes', circuit: 'Circuit', stars: 'Stars', leaves: 'Leaves',
  waves: 'Waves', bubbles: 'Bubbles', drips: 'Drips', dots: 'Dots', stripes: 'Stripes', weave: 'Woven', bricks: 'Bricks', hex: 'Honeycomb', pixels: 'Pixels', scales: 'Scales', paper: 'Paper', camo: 'Camouflage', sunset: 'Sunset', cobble: 'Cobbles',
}
export const TEXTURE_IDS = Object.keys(TEXTURES) as TextureId[]

export interface Squares {
  light: Hex
  dark: Hex
  texture: TextureId
  /** From 0 to 1. */
  strength: number
}

/** The squares as one picture. `size` is squares per side, so a sample can be smaller than a whole board. */
export function boardSvg({ light, dark, texture, strength }: Squares, size = 8, pictures: { light?: string; dark?: string } = {}): string {
  const box = size * 100
  let out = `<rect width="${box}" height="${box}" fill="${light}"/>`
  let darks = ''
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if ((x + y) % 2) darks += `M${x * 100} ${y * 100}h100v100h-100z`
  out += `<path d="${darks}" fill="${dark}"/>`
  for (const [name, src] of Object.entries(pictures)) {
    if (!src) continue
    out += `<defs><image id="${name}" href="${src}" width="100" height="100" preserveAspectRatio="xMidYMid slice"/></defs>`
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (((x + y) % 2 === 1) === (name === 'dark')) out += `<use href="#${name}" x="${x * 100}" y="${y * 100}"/>`
  }
  if (texture !== 'none' && strength > 0) {
    const shades = [light, dark].map((c) => {
      const b = brightness(c)
      return { hi: lighter(c, b > 0.7 ? 0.7 : 0.38), lo: darker(c, b < 0.05 ? 0.6 : 0.3) }
    })
    out += `<g opacity="${n(strength * 100)}%">`
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const isDark = (x + y) % 2 === 1
        const inside = TEXTURES[texture]({ x, y, dark: isDark, ...shades[+isDark], r: seeded(31 + x * 97 + y * 1013) })
        out += `<svg x="${x * 100}" y="${y * 100}" width="100" height="100">${inside}</svg>`
      }
    out += '</g>'
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}">${out}</svg>`
}
