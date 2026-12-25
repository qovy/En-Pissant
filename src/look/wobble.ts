/** Makes a clean drawing look hand-made: cuts its lines into short pieces and nudges each point a little. */

type Pt = [number, number]

/** Smooth noise, so neighbouring points move together. */
function noise(x: number, y: number, seed: number) {
  const f = (a: number, b: number) => Math.sin(x * a + y * b + seed)
  return (f(0.13, 0.09) + f(-0.11, 0.17) + f(0.29, -0.21) * 0.6) / 2.6
}

function arc(from: Pt, r: number, large: boolean, sweep: boolean, to: Pt, ry: number): Pt[] {
  // Squeezed upright, an ellipse is a circle.
  const k = r / ry
  const [x1, y1, x2, y2] = [from[0], from[1] * k, to[0], to[1] * k]
  const half = Math.hypot(x2 - x1, y2 - y1) / 2
  r = Math.max(r, half)
  const off = Math.sqrt(Math.max(0, r * r - half * half)) * (large === sweep ? -1 : 1)
  const cx = (x1 + x2) / 2 - ((y2 - y1) / (2 * half)) * off
  const cy = (y1 + y2) / 2 + ((x2 - x1) / (2 * half)) * off
  const a = Math.atan2(y1 - cy, x1 - cx)
  let turn = Math.atan2(y2 - cy, x2 - cx) - a
  if (sweep && turn < 0) turn += Math.PI * 2
  if (!sweep && turn > 0) turn -= Math.PI * 2
  const n = Math.max(2, Math.ceil((Math.abs(turn) * r) / 5))
  return Array.from({ length: n }, (_, i) => {
    const t = a + (turn * (i + 1)) / n
    return [cx + r * Math.cos(t), (cy + r * Math.sin(t)) / k]
  })
}

export function wobble(d: string, amount: number, seed: number): string {
  let at: Pt = [0, 0]
  let start: Pt = [0, 0]
  let out = ''
  const put = ([x, y]: Pt, cmd = 'L') => {
    out += `${cmd}${(x + noise(x, y, seed) * amount).toFixed(1)} ${(y + noise(y, x, seed + 9) * amount).toFixed(1)}`
    at = [x, y]
  }
  const line = (to: Pt) => {
    const from = at
    const n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 7))
    for (let i = 1; i <= n; i++) put([from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n])
  }
  const curve = (pts: Pt[]) => {
    const p = [at, ...pts]
    for (let i = 1; i <= 8; i++) {
      // Halving between control points works for curves of any degree.
      let q = p
      while (q.length > 1) q = q.slice(1).map((b, j): Pt => [q[j][0] + ((b[0] - q[j][0]) * i) / 8, q[j][1] + ((b[1] - q[j][1]) * i) / 8])
      put(q[0])
    }
  }
  for (const [, cmd, rest] of d.matchAll(/([MLHVCQAZ])([^MLHVCQAZ]*)/g)) {
    const n = rest.trim() ? rest.trim().split(/[\s,]+/).map(Number) : []
    if (cmd === 'M') put((start = [n[0], n[1]]), 'M')
    else if (cmd === 'H') for (const x of n) line([x, at[1]])
    else if (cmd === 'V') for (const y of n) line([at[0], y])
    else if (cmd === 'L') for (let i = 0; i < n.length; i += 2) line([n[i], n[i + 1]])
    else if (cmd === 'A') for (let i = 0; i < n.length; i += 7) arc(at, n[i], !!n[i + 3], !!n[i + 4], [n[i + 5], n[i + 6]], n[i + 1]).forEach((p) => put(p))
    else if (cmd === 'Z') {
      out += 'Z'
      at = start
    } else {
      const size = cmd === 'C' ? 6 : 4
      for (let i = 0; i < n.length; i += size) curve(Array.from({ length: size / 2 }, (_, j): Pt => [n[i + j * 2], n[i + j * 2 + 1]]))
    }
  }
  return out
}
