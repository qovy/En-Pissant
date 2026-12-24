import { fileOf, rankOf, type Color, type Square } from '../core/types'

export type ArrowColour = 'main' | 'alt' | 'third' | 'faint'
export interface Arrow {
  from: Square
  to: Square
  colour: ArrowColour
}

const centre = (sq: Square, o: Color) =>
  o === 'w' ? [fileOf(sq) + 0.5, 7.5 - rankOf(sq)] : [7.5 - fileOf(sq), rankOf(sq) + 0.5]

const HEAD = 0.38
const HALF = 0.09

function outline({ from, to }: Arrow, o: Color): string {
  const [x1, y1] = centre(from, o)
  const [x2, y2] = centre(to, o)
  const dx = x2 - x1
  const dy = y2 - y1
  const knight = Math.abs(dx * dy) === 2
  // Knight arrows go round the corner, the long leg first.
  const corner = knight ? (Math.abs(dx) > Math.abs(dy) ? [x2, y1] : [x1, y2]) : [x1, y1]
  const [cx, cy] = corner
  const len = Math.hypot(x2 - cx, y2 - cy)
  const ux = (x2 - cx) / len
  const uy = (y2 - cy) / len
  const nx = -uy
  const ny = ux
  const neck = len - HEAD
  const at = (along: number, side: number) =>
    `${(cx + ux * along + nx * side).toFixed(3)} ${(cy + uy * along + ny * side).toFixed(3)}`
  const tip = `L${at(neck, HALF)} L${at(neck, HALF * 2.6)} L${at(len, 0)} L${at(neck, -HALF * 2.6)} L${at(neck, -HALF)}`
  if (!knight) return `M${at(0.32, HALF)} ${tip} L${at(0.32, -HALF)} Z`
  const lx = Math.sign(cx - x1)
  const ly = Math.sign(cy - y1)
  const sx = x1 + lx * 0.32
  const sy = y1 + ly * 0.32
  // Work out which side of the short leg faces back towards the start.
  const inner = nx * lx + ny * ly < 0 ? 1 : -1
  const p = (x: number, y: number) => `${x.toFixed(3)} ${y.toFixed(3)}`
  const near = [cx - lx * HALF, cy - ly * HALF]
  const far = [cx + lx * HALF, cy + ly * HALF]
  const first = `M${p(sx + ux * HALF, sy + uy * HALF)} L${p(near[0] + ux * HALF, near[1] + uy * HALF)}`
  const last = `L${p(far[0] - ux * HALF, far[1] - uy * HALF)} L${p(sx - ux * HALF, sy - uy * HALF)} Z`
  return `${first} L${at(neck, HALF * inner)} L${at(neck, HALF * 2.6 * inner)} L${at(len, 0)} L${at(neck, -HALF * 2.6 * inner)} L${at(neck, -HALF * inner)} ${last}`
}

export function Arrows({ arrows, orientation }: { arrows: Arrow[]; orientation: Color }) {
  return (
    <svg className="ep-arrows" viewBox="0 0 8 8" aria-hidden="true">
      {arrows.map((a) => (
        <path key={a.from + a.to} data-arrow={a.from + a.to} className={`ep-arrow-${a.colour}`} d={outline(a, orientation)} />
      ))}
    </svg>
  )
}
