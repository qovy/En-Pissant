/** Small colour helpers. Colours are always written as #rrggbb. */
export type Hex = string
export const isHex = (x: unknown): x is Hex => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)

export const rgb = (c: Hex) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number]
const hex = (v: number[]) => `#${v.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('')}`

/** `t` of 0 gives `a`, 1 gives `b`. */
export const mix = (a: Hex, b: Hex, t: number): Hex => {
  const y = rgb(b)
  return hex(rgb(a).map((x, i) => x + (y[i] - x) * t))
}
export const darker = (c: Hex, t: number) => mix(c, '#000000', t)
export const lighter = (c: Hex, t: number) => mix(c, '#ffffff', t)
export const alpha = (c: Hex, a: number) => `rgb(${rgb(c).join(' ')} / ${a})`

/** How bright a colour looks, from 0 to 1. */
export const brightness = (c: Hex) => {
  const [r, g, b] = rgb(c).map((v) => (v /= 255) && (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a: Hex, b: Hex) => {
  const [x, y] = [brightness(a), brightness(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

/** The given colour, made lighter or darker until it can be read on all of these backgrounds. */
export function readable(c: Hex, on: Hex[], least = 4.5): Hex {
  const worst = (x: Hex) => Math.min(...on.map((o) => contrast(x, o)))
  if (worst(c) >= least) return c
  const end = worst('#ffffff') > worst('#000000') ? '#ffffff' : '#000000'
  for (let t = 0.05; t < 1; t += 0.05) {
    const x = mix(c, end, t)
    if (worst(x) >= least) return x
  }
  return end
}
