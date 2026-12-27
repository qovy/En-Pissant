import type { PieceSymbol } from '../core/types'

/** Which colour of the palette fills a part. */
export type Tone = 'fill' | 'shade' | 'detail'
export interface Shape {
  /** Filled outlines, back to front. */
  body: (string | [string, Tone])[]
  /** Thin lines on top. */
  lines?: string
  /** Small filled marks on top. */
  dots?: [number, number, number][]
}
export type Family = Record<PieceSymbol, Shape>

/** All artwork is original, drawn for En Pissant in a 100 by 100 box. */

const circle = (x: number, y: number, r: number) => `M${x} ${y - r} A${r} ${r} 0 1 1 ${x - 0.1} ${y - r} Z`

/** A turned piece: the right-hand side, as distances from the middle, mirrored to the left. */
type Seg = [number, number] | [number, number, number, number, number, number]
function turned(...segs: Seg[]): string {
  const end = (s: Seg) => (s.length === 2 ? s : ([s[4], s[5]] as [number, number]))
  const right = segs.map((s, i) =>
    s.length === 2 ? `${i ? 'L' : 'M'}${50 + s[0]} ${s[1]}` : `C${50 + s[0]} ${s[1]} ${50 + s[2]} ${s[3]} ${50 + s[4]} ${s[5]}`,
  )
  const last = end(segs.at(-1)!)
  const left = [`L${50 - last[0]} ${last[1]}`]
  for (let i = segs.length - 1; i > 0; i--) {
    const s = segs[i]
    const [x, y] = end(segs[i - 1])
    left.push(s.length === 2 ? `L${50 - x} ${y}` : `C${50 - s[2]} ${s[3]} ${50 - s[0]} ${s[1]} ${50 - x} ${y}`)
  }
  return `${right.join(' ')} ${left.join(' ')} Z`
}

/* ---------- House: round and friendly, with a drop for a pawn ---------- */

const FOOT = 'M24 90 V84 Q24 78 31 78 H69 Q76 78 76 84 V90 Z'
export const house: Family = {
  p: { body: ['M42 58 C42 67 35 71 32 78 H68 C65 71 58 67 58 58 Z', FOOT, 'M50 25 C52 30 66 34 66 46 A16 14.5 0 0 1 34 46 C34 34 48 30 50 25 Z'] },
  r: { body: ['M36 42 L33 78 H67 L64 42 Z', FOOT, 'M27 17 H37 V24 H45 V17 H55 V24 H63 V17 H73 V35 L66 43 H34 L27 35 Z'], lines: 'M34 43 H66' },
  n: {
    body: [
      'M34 78 C33 66 42 60 47 50 C41 53 38 55 34 60 C31 64 26 64 22 61 C17 57 17 53 20 48 C25 40 29 35 31 28 C32 23 32 18 35 13 C39 15 42 17 44 20 C48 17 50 15 53 14 C54 17 54 19 53 22 C67 27 74 42 73 58 C73 66 70 72 69 78 Z',
      FOOT,
    ],
    lines: 'M56 30 C64 37 66 47 65 57 M24 55 L29 53',
    dots: [[40, 32, 3.4]],
  },
  b: {
    body: [
      'M42 58 C42 66 35 70 32 78 H68 C65 70 58 66 58 58 Z',
      FOOT,
      'M50 18 C60 26 68 36 68 46 C68 54 62 58 50 58 C38 58 32 54 32 46 C32 36 40 26 50 18 Z',
      circle(50, 14, 6),
      'M37 57 H63 Q66 57 66 60 Q66 63 63 63 H37 Q34 63 34 60 Q34 57 37 57 Z',
    ],
    lines: 'M58 28 L48 43',
  },
  q: {
    body: [
      'M33 60 L30 78 H70 L67 60 Z',
      FOOT,
      'M31 62 L18 31 L34 43 L38 22 L50 40 L62 22 L66 43 L82 31 L69 62 Z',
      [18, 82].map((x) => circle(x, 29, 5)).join(' ') + [38, 62].map((x) => circle(x, 19, 5)).join(' '),
    ],
    lines: 'M33 68 H67',
  },
  k: {
    body: [
      'M35 60 L31 78 H69 L65 60 Z',
      FOOT,
      'M46.5 7 H53.5 V13 H60 V20 H53.5 V32 H46.5 V20 H40 V13 H46.5 Z',
      'M50 28 C54 28 57 31 57 35 C66 30 79 34 79 46 C79 54 72 60 67 64 H33 C28 60 21 54 21 46 C21 34 34 30 43 35 C43 31 46 28 50 28 Z',
    ],
    lines: 'M34 70 H66 M50 40 V56',
  },
}

/* ---------- Club: slender turned pieces, the way tournament sets look ---------- */

const STAND = turned([17, 76], [18, 82, 27, 81, 27, 87], [27, 92])
const ring = (y: number, w: number) => turned([w - 2, y], [w, y, w, y + 5, w - 2, y + 5])
export const club: Family = {
  p: { body: [turned([6, 50], [7, 62, 14, 66, 16, 76]), STAND, circle(50, 37, 13), ring(49, 13)] },
  r: {
    body: [turned([12, 42], [12, 58, 16, 66, 18, 76]), STAND, 'M30 17 H38.5 V24 H45.5 V17 H54.5 V24 H61.5 V17 H70 V33 L65 41 H35 L30 33 Z', ring(41, 17)],
    lines: 'M32 33 H68',
  },
  n: {
    body: [
      'M32 77 C31 64 43 58 47 47 C42 51 38 52 35 57 C32 60 27 60 24 57 C19 53 20 49 23 44 L33 29 C34 25 36 21 40 19 L41 10 L49 17 C66 19 75 35 73 54 C72 64 69 70 69 77 Z',
      STAND,
    ],
    lines: 'M49 17 C58 27 62 40 60 56 M57 21 C66 30 69 42 67 57 M27 52 L31 50',
    dots: [[41, 31, 3.2]],
  },
  b: {
    body: [turned([7, 52], [8, 64, 15, 68, 17, 76]), STAND, 'M50 14 C59 21 66 31 66 40 C66 48 60 52 50 52 C40 52 34 48 34 40 C34 31 41 21 50 14 Z', circle(50, 11, 4.6), ring(51, 16)],
    lines: 'M60 24 L51 38',
  },
  q: {
    body: [
      turned([12, 44], [9, 60, 15, 68, 19, 76]),
      STAND,
      'M38 43 L25 21 L38 29 L42 15 L50 27 L58 15 L62 29 L75 21 L62 43 Z',
      [25, 75].map((x) => circle(x, 19, 4)).join(' ') + [42, 58].map((x) => circle(x, 13, 4)).join(' '),
      ring(43, 18),
    ],
  },
  k: {
    body: [
      turned([12, 44], [9, 60, 15, 68, 19, 76]),
      STAND,
      'M46.5 4 H53.5 V9.5 H60 V16 H53.5 V25 H46.5 V16 H40 V9.5 H46.5 Z',
      turned([7, 23], [16, 23, 23, 26, 19, 34], [13, 44]),
      ring(43, 18),
    ],
    lines: 'M34 32 Q50 38 66 32',
  },
}

/* ---------- Bold: broad and simple, easy to tell apart on a small phone ---------- */

const slab = (half: number) => `M${50 - half + 4} 93 Q${50 - half} 93 ${50 - half} 89 V86 Q${50 - half} 78 ${50 - half + 8} 78 H${50 + half - 8} Q${50 + half} 78 ${50 + half} 86 V89 Q${50 + half} 93 ${50 + half - 4} 93 Z`
const pill = (y: number, half: number, h: number) => `M${50 - half + h / 2} ${y} H${50 + half - h / 2} A${h / 2} ${h / 2} 0 0 1 ${50 + half - h / 2} ${y + h} H${50 - half + h / 2} A${h / 2} ${h / 2} 0 0 1 ${50 - half + h / 2} ${y} Z`
export const bold: Family = {
  p: { body: [turned([9, 50], [10, 64, 19, 68, 22, 80]), slab(29), circle(50, 33, 17.5), pill(48, 20, 8)] },
  r: {
    body: [turned([20, 38], [20, 56, 25, 68, 26, 80]), slab(34), 'M22 12 H33 Q35 12 35 14 V22 H43 V14 Q43 12 45 12 H55 Q57 12 57 14 V22 H65 V14 Q65 12 67 12 H78 Q81 12 81 15 V33 Q81 42 72 42 H28 Q19 42 19 33 V15 Q19 12 22 12 Z'],
  },
  n: {
    body: [
      'M25 81 C25 66 43 61 46 48 C41 52 37 53 34 58 C30 64 22 65 17 60 C12 55 12 49 16 43 L27 28 C28 22 30 18 34 15 L35 7 Q36 3 40 6 L49 13 C72 15 85 36 82 61 C81 70 78 75 77 81 Z',
      ['M50 13 C72 15 85 36 82 61 C81 70 78 75 77 81 H66 C75 60 71 32 50 13 Z', 'shade'],
      slab(33),
    ],
    dots: [[38, 31, 4], [21, 53, 2.2]],
  },
  b: {
    body: [turned([12, 58], [13, 68, 21, 71, 24, 80]), slab(32), circle(50, 12, 7), 'M50 15 C64 24 74 35 74 46 C74 55 65 59 50 59 C35 59 26 55 26 46 C26 35 36 24 50 15 Z', pill(57, 22, 8)],
    lines: 'M62 29 L52 44',
  },
  q: {
    body: [
      turned([24, 58], [22, 68, 26, 72, 28, 80]),
      slab(34),
      'M26 63 L14.5 32 L29.5 44 L32 22 L43.5 39 L50 18 L56.5 39 L68 22 L70.5 44 L85.5 32 L74 63 Z',
      [14, 86].map((x) => circle(x, 30, 5.2)).join(' ') + [32, 68].map((x) => circle(x, 19, 5.2)).join(' ') + circle(50, 14, 5.4),
      pill(59, 27, 8),
    ],
  },
  k: {
    body: [
      turned([24, 60], [22, 68, 26, 72, 28, 80]),
      slab(34),
      'M46 5 H54 Q55 5 55 6 V11 H62 Q63 11 63 12 V20 Q63 21 62 21 H55 V36 H45 V21 H38 Q37 21 37 20 V12 Q37 11 38 11 H45 V6 Q45 5 46 5 Z',
      'M50 37 C56 29 84 28 84 47 C84 55 77 60 74 65 H26 C23 60 16 55 16 47 C16 28 44 29 50 37 Z',
      pill(60, 27, 8),
    ],
    lines: 'M50 41 V54',
  },
}

/* ---------- Block: bare geometry ---------- */

export const block: Family = {
  p: { body: ['M29 88 A21 21 0 0 1 71 88 Z', circle(50, 53, 13)] },
  r: { body: ['M24 88 V28 H37 V40 H43.5 V28 H56.5 V40 H63 V28 H76 V88 Z'] },
  n: { body: ['M30 88 L46 60 L27 64 L18 49 L42 22 L43 11 L54 19 C74 28 78 54 74 88 Z'], dots: [[45, 37, 4]] },
  b: { body: ['M50 10 C68 34 74 58 74 88 H26 C26 58 32 34 50 10 Z'], lines: 'M60 34 L45 58' },
  q: { body: ['M26 88 L17 32 L34 52 L50 22 L66 52 L83 32 L74 88 Z', circle(17, 27, 6) + circle(50, 16, 6) + circle(83, 27, 6)] },
  k: { body: ['M25 88 V48 H75 V88 Z', 'M43 10 H57 V21 H68 V34 H57 V48 H43 V34 H32 V21 H43 Z'], lines: 'M25 68 H75' },
}

/* ---------- Court: a medieval household ---------- */

const SHOULDERS = 'M24 91 C24 76 36 70 50 70 C64 70 76 76 76 91 Z'
export const court: Family = {
  p: {
    body: [
      'M31 91 C31 78 39 72 50 72 C61 72 69 78 69 91 Z',
      ['M39 52 H61 V63 C61 71 56 75 50 75 C44 75 39 71 39 63 Z', 'shade'],
      'M27 54 C35 50 36 33 50 33 C64 33 65 50 73 54 C73 59 27 59 27 54 Z',
    ],
    lines: 'M50 33 V48',
    dots: [[45, 64, 2.2], [55, 64, 2.2]],
  },
  r: {
    body: ['M32 34 H68 L72 91 H28 Z', 'M24 13 H35.5 V21 H44 V13 H56 V21 H64.5 V13 H76 V35 H24 Z', ['M42 91 V76 A8 8 0 0 1 58 76 V91 Z', 'detail']],
    lines: 'M24 35 H76 M36 48 H46 M56 58 H66 M35 66 H42',
    dots: [[50, 50, 3.4]],
  },
  n: {
    body: [
      'M52 15 C64 2 82 10 87 28 C80 25 77 30 79 40 C72 28 62 22 52 15 Z',
      'M32 91 C31 72 43 64 48 52 C43 55 39 57 35 61 C32 64 27 64 23 61 C18 57 19 52 22 47 L33 31 C34 27 36 23 40 21 L42 11 L50 18 C68 21 77 40 75 62 C74 74 72 82 72 91 Z',
    ],
    lines: 'M34 30 L53 46 M29 40 L42 56 M53 46 C60 52 64 62 63 72 M32 82 H72',
    dots: [[44, 31, 3.2]],
  },
  b: {
    body: [SHOULDERS, ['M37 50 H63 V60 C63 70 57 76 50 76 C43 76 37 70 37 60 Z', 'shade'], 'M30 53 C27 34 38 18 50 7 C62 18 73 34 70 53 C60 49 40 49 30 53 Z'],
    lines: 'M50 18 V42 M41 29 H59',
    dots: [[44, 60, 2.2], [56, 60, 2.2]],
  },
  q: {
    body: [
      'M30 40 C18 60 25 76 19 91 H81 C75 76 82 60 70 40 Z',
      ['M36 40 H64 V56 C64 68 57 74 50 74 C43 74 36 68 36 56 Z', 'shade'],
      'M31 43 L22 16 L37 28 L50 9 L63 28 L78 16 L69 43 Z',
    ],
    lines: 'M34 36 H66 M45 65 Q50 69 55 65 M40 91 Q50 80 60 91',
    dots: [[43, 54, 2.6], [57, 54, 2.6]],
  },
  k: {
    body: [
      SHOULDERS,
      ['M35 40 H65 V60 H35 Z', 'shade'],
      'M33 54 C38 60 45 57 50 57 C55 57 62 60 67 54 C70 72 60 84 50 90 C40 84 30 72 33 54 Z',
      'M46.5 3 H53.5 V8 H59 V14 H53.5 V24 H46.5 V14 H41 V8 H46.5 Z',
      'M29 44 L24 24 H35 V29 H44 V22 H56 V29 H65 V24 H76 L71 44 Z',
    ],
    lines: 'M44 67 Q50 71 56 67 M31 38 H69',
    dots: [[43, 50, 2.6], [57, 50, 2.6]],
  },
}

/* ---------- Robots ---------- */

export const robot: Family = {
  p: {
    body: ['M36 66 H64 L73 90 H60 L54 76 H46 L40 90 H27 Z', 'M48 28 H52 V40 H48 Z', 'M29 58 A21 21 0 0 1 71 58 V67 H29 Z', ['M37 52 H63 V60 H37 Z', 'detail'], circle(50, 27, 4)],
  },
  r: {
    body: ['M26 13 H41 V42 H26 Z M59 13 H74 V42 H59 Z', 'M30 38 H70 V68 H30 Z', 'M20 66 H80 V90 H20 Z'],
    lines: 'M26 22 H41 M59 22 H74 M38 50 H62 M38 57 H62',
    dots: [[31, 78, 4], [50, 78, 4], [69, 78, 4]],
  },
  n: {
    body: ['M33 90 L43 64 L27 67 L17 55 L34 33 L38 12 L49 24 L64 28 L77 50 L72 90 Z', ['M56 34 L67 48 L64 80 L56 80 L58 54 Z', 'shade']],
    lines: 'M24 57 L33 56',
    dots: [[42, 38, 4.2]],
  },
  b: {
    body: ['M34 50 L20 74 V88 L34 77 Z M66 50 L80 74 V88 L66 77 Z', 'M42 76 H58 L62 91 H38 Z', 'M50 7 C63 20 67 36 67 52 V77 H33 V52 C33 36 37 20 50 7 Z', ['M50 7 C56 13 60 20 63 28 H37 C40 20 44 13 50 7 Z', 'shade']],
    dots: [[50, 47, 7]],
  },
  q: {
    body: [
      'M36 60 H64 L74 90 H26 Z',
      'M31 40 L18 20 L24 16 L41 38 Z M69 40 L82 20 L76 16 L59 38 Z M46.5 40 V14 H53.5 V40 Z',
      'M26 36 H74 L66 62 H34 Z',
      ['M34 43 H66 L64 51 H36 Z', 'detail'],
      circle(20, 17, 5.5) + circle(80, 17, 5.5) + circle(50, 12, 5.5),
    ],
    lines: 'M34 76 H66',
  },
  k: {
    body: [
      'M36 66 H64 L74 90 H26 Z',
      'M46 5 H54 V12 H62 V20 H54 V34 H46 V20 H38 V12 H46 Z',
      'M17 42 H27 V58 H17 Z M73 42 H83 V58 H73 Z',
      'M25 32 H75 V68 H25 Z',
    ],
    lines: 'M39 59 H61 M36 79 H64',
    dots: [[39, 47, 5], [61, 47, 5]],
  },
}

/* ---------- Throne room: the smallest room of the palace ---------- */

export const throne: Family = {
  p: { body: ['M50 32 C55 46 70 55 70 70 A20 20 0 0 1 30 70 C30 55 45 46 50 32 Z'], lines: 'M39 70 C39 75 42 79 46 80' },
  r: {
    body: ['M24 28 V79 A26 10 0 0 0 76 79 V28 Z', 'M24 28 A26 11 0 1 0 76 28 A26 11 0 1 0 24 28 Z', ['M40 28 A10 4.5 0 1 0 60 28 A10 4.5 0 1 0 40 28 Z', 'detail']],
    lines: 'M26 58 H30 M35 61 H40 M46 62 H54 M60 61 H65 M70 58 H74',
  },
  n: {
    body: [
      'M22 68 C24 84 40 91 56 91 C76 91 88 78 87 54 C80 62 70 62 58 56 Z',
      ['M25 33 L7 37 C8 45 16 49 27 47 Z', 'detail'],
      circle(43, 38, 20),
    ],
    lines: 'M50 70 C56 78 68 78 74 69',
    dots: [[37, 33, 3.6]],
  },
  b: { body: ['M46 9 H54 V58 H46 Z', 'M27 84 C27 64 38 54 50 54 C62 54 73 64 73 84 Z', 'M21 81 H79 V91 H21 Z', 'M43 7 H57 V15 H43 Z'], lines: 'M36 74 C37 68 40 65 44 63' },
  q: {
    body: ['M28 52 Q28 44 36 44 H64 Q72 44 72 52 V83 Q72 91 64 91 H36 Q28 91 28 83 Z', 'M31 46 L21 19 L37 31 L50 12 L63 31 L79 19 L69 46 Z', ['M50 54 C53 62 60 66 60 74 A10 9.5 0 0 1 40 74 C40 66 47 62 50 54 Z', 'detail']],
    lines: 'M31 46 H69',
  },
  k: {
    body: [
      'M46 4 H54 V10 H60 V17 H54 V28 H46 V17 H40 V10 H46 Z',
      'M27 25 H73 V54 H27 Z',
      'M38 74 L33 91 H67 L62 74 Z',
      'M20 52 H80 C80 70 70 79 50 79 C30 79 20 70 20 52 Z',
      ['M20 50 H80 V58 H20 Z', 'shade'],
    ],
    lines: 'M60 34 H67',
  },
}

/* ---------- Solids: plain bodies on a table ---------- */

export const solids: Family = {
  p: { body: [circle(50, 68, 21)] },
  r: { body: ['M27 34 H73 V89 H27 Z'], lines: 'M27 47 H73' },
  n: { body: ['M31 89 V68 H47 L23 57 L47 20 H73 V89 Z'], dots: [[50, 38, 4.5]] },
  b: { body: ['M50 11 L74 89 H26 Z'], lines: 'M38 56 L62 45' },
  q: { body: ['M25 28 H75 L56 58 L75 89 H25 L44 58 Z', circle(50, 17, 10)] },
  k: { body: ['M37 28 H63 V89 H37 Z', 'M21 37 H79 V53 H21 Z', 'M42 8 H58 V28 H42 Z'] },
}

/* ---------- Letters on counters ---------- */

const counter = circle(50, 50, 40)
export const letters: Family = {
  p: { body: [circle(50, 50, 30)], lines: 'M43 66 V34 H51 A9 9 0 0 1 51 52 H43' },
  r: { body: [counter], lines: 'M38 72 V28 H52 A11.5 11.5 0 0 1 52 51 H38 M51 51 L64 72' },
  n: { body: [counter], lines: 'M36 72 V28 L64 72 V28' },
  b: { body: [counter], lines: 'M38 28 H51 A10 10 0 0 1 51 48 H38 M51 48 A12 12 0 0 1 51 72 H38 V28' },
  q: { body: [counter], lines: 'M50 28 A17 21 0 1 1 49.9 28 M54 59 L67 74' },
  k: { body: [counter], lines: 'M37 28 V72 M64 28 L38 54 M47 45 L65 72' },
}

/* ---------- Origami: folded facets, from the lightest (0) to the darkest (3) ---------- */

export type Facet = [string, 0 | 1 | 2 | 3]
export const origami: Record<PieceSymbol, Facet[]> = {
  p: [['28 89 50 62 50 89', 0], ['72 89 50 62 50 89', 2], ['50 30 32 48 50 66', 1], ['50 30 68 48 50 66', 3]],
  r: [['27 89 34 44 50 44 50 89', 0], ['73 89 66 44 50 44 50 89', 2], ['24 18 37 30 34 47 24 42', 1], ['37 30 50 18 50 47 34 47', 0], ['50 18 63 30 66 47 50 47', 3], ['76 18 63 30 66 47 76 42', 2]],
  n: [['31 89 52 52 52 89', 0], ['52 52 78 48 72 89 52 89', 2], ['52 52 54 18 78 48', 3], ['38 24 54 18 52 52', 1], ['38 24 17 53 52 52', 0], ['17 53 30 64 52 52', 2], ['38 24 41 8 54 18', 3]],
  b: [['50 9 32 42 50 62', 0], ['50 9 68 42 50 62', 2], ['26 89 38 49 50 62 50 89', 1], ['74 89 62 49 50 62 50 89', 3]],
  q: [['16 22 30 62 50 62', 0], ['84 22 70 62 50 62', 3], ['50 8 36 62 50 62', 1], ['50 8 64 62 50 62', 2], ['30 62 50 62 50 89 25 89', 0], ['70 62 50 62 50 89 75 89', 2]],
  k: [['50 3 39 15 50 30', 0], ['50 3 61 15 50 30', 2], ['20 32 50 28 50 62 32 62', 1], ['80 32 50 28 50 62 68 62', 3], ['32 62 50 62 50 89 25 89', 0], ['68 62 50 62 50 89 75 89', 2]],
}

/* ---------- Pixels: o is the body, d a detail. Shadow and dark edge are added when it is drawn ---------- */

/** Rows given up to and including the middle column, then mirrored. */
const both = (rows: string[]) => rows.map((r) => (r = r.padEnd(8)) + [...r.slice(0, 7)].reverse().join(''))
export const pixels: Record<PieceSymbol, string[]> = {
  p: both(['', '', '', '', '      oo', '     ooo', '     ooo', '     ooo', '      oo', '    dddd', '      oo', '      oo', '     ooo', '    oooo', '   ooooo']),
  r: both(['', '  oo  oo', '  oo  oo', '  oooooo', '  oooooo', '   ddddd', '    oooo', '    oooo', '    oood', '    oood', '    oooo', '    oooo', '   ooooo', '  oooooo', '  oooooo']),
  b: both(['       d', '       o', '      oo', '     ooo', '    oooo', '    oood', '    oddd', '    oood', '     ooo', '    dddd', '      oo', '      oo', '     ooo', '   ooooo', '   ooooo']),
  q: both([' d   d', ' o   o', ' oo  oo', ' oo  ooo', ' ooo ooo', '  oooooo', '  oooooo', '  ooodoo', '   ooooo', '   ddddd', '     ooo', '     ooo', '    oooo', '  oooooo', '  oooooo']),
  k: both(['       d', '      dd', '       d', '  oo   d', ' oooo  o', ' oooooo', ' oooooo', ' oooooo', '  oooooo', '   ooooo', '   ddddd', '     ooo', '    oooo', '  oooooo', '  oooooo']).map((r, i) => (i > 4 && i < 8 ? r.slice(0, 7) + 'o' + r.slice(8) : r)),
  n: ['', '     o  o', '     oooooo', '    oooooooo', '   ooddoooodo', '  oooooooooddo', ' ooooooooooodo', ' odoooo oooodo', '  ooo  ooooodo', '      ooooooo', '     ooooooo', '    ooooooo', '    oooooooo', '   oooooooooo', '   oooooooooo'],
}

/* ---------- Staunton: the slim turned pieces of a tournament hall ---------- */

const plinth = (w: number) => [
  turned([w - 6.5, 78], [w - 6, 81.5, w - 1, 82, w - 0.5, 86]),
  turned([w - 0.5, 86], [w + 1.6, 86, w + 1.6, 92.5, w - 0.5, 92.5]),
]
const collar = (y: number, w: number, h = 3.4) => turned([w - h / 2, y], [w + 0.6, y, w + 0.6, y + h, w - h / 2, y + h])
export const staunton: Family = {
  p: { body: [turned([6, 48], [6.6, 62, 11, 70, 16.5, 78.5]), ...plinth(23), circle(50, 33.5, 12.2), collar(45.4, 13), collar(48.8, 9.6, 2.6)] },
  r: {
    body: [
      turned([12.4, 38], [12.4, 56, 14.6, 68, 20, 78.5]), ...plinth(26.5),
      'M28.5 17 H37 V22.6 H45 V17 H55 V22.6 H63 V17 H71.5 V29 C71.5 33 68 35 65.500 36.500 H34.5 C32 35 28.5 33 28.5 29 Z',
      collar(36, 17), collar(39.4, 14.4, 2.6),
    ],
    lines: 'M29.5 28 H70.5',
  },
  n: {
    body: [
      'M31.500 78.500 C31.500 66 44 59.500 47.600 48.500 C44 51 40.500 51.600 37.600 53.600 C34.600 55.800 33.600 59.600 30 60.800 C27.600 61.600 25.800 60 24.600 59.400 C22 58.800 20 56 20.200 53 C20.400 50 23 47 25 43.500 C27 40 28 36.500 29.600 32.500 C31 28.800 33.600 26 36.400 23.600 C36.200 19.500 37 14.500 39.400 10.500 C42 12.500 44.600 15 46.400 18.200 C62 18.500 73 31 74 49 C74.600 60 71 69 71.500 78.500 Z',
      ['M46.400 18.200 C62 18.500 73 31 74 49 C74.600 60 71 69 71.500 78.500 H64.500 C68 60 66.500 32 46.400 18.200 Z', 'shade'],
      ...plinth(25.5),
    ],
    lines: 'M24.800 53.600 C26.200 53 27.200 52 27.600 50.800 M29 59.600 C31 57.500 32.500 55.500 35.500 53.800 M40.500 24 C41 21 40.600 18 39.800 15.500',
    dots: [[38.6, 32.4, 2]],
  },
  b: {
    body: [
      turned([7, 53], [7.400, 65, 12.500, 71, 18, 78.5]), ...plinth(24.5), circle(50, 13.6, 3.8),
      'M50 16.500 C57.500 22.500 63.200 30.500 63.200 38.500 C63.200 44.500 59.500 48.500 56.500 50.500 H43.500 C40.500 48.500 36.800 44.500 36.800 38.500 C36.800 30.500 42.500 22.500 50 16.500 Z',
      collar(49.6, 13.6), collar(53, 10.4, 2.6),
    ],
    lines: 'M57.600 25.500 L51.500 36.500',
  },
  q: {
    body: [
      turned([9.5, 46], [8.6, 62, 13.500, 70, 20, 78.5]), ...plinth(26.5), circle(50, 13.4, 4),
      'M39.500 42.500 C38 34 34.500 27.500 29.500 22 C32.500 23.600 35 23.400 36.800 20 C38.800 23.400 41.600 23 43.200 18.400 C45 22 48 21.800 50 17.400 C52 21.800 55 22 56.800 18.400 C58.400 23 61.200 23.400 63.200 20 C65 23.400 67.500 23.600 70.500 22 C65.500 27.500 62 34 60.500 42.500 Z',
      collar(41.6, 15.6), collar(45, 12.4, 2.6),
    ],
    lines: 'M37.500 34.500 Q50 38.500 62.500 34.500',
  },
  k: {
    body: [
      turned([9.5, 46], [8.6, 62, 13.500, 70, 20, 78.5]), ...plinth(26.5),
      'M48 5 H52 L51.500 9.400 L56.400 8.900 V13 L51.500 12.500 L52.400 20 H47.600 L48.500 12.500 L43.600 13 V8.900 L48.500 9.400 Z',
      turned([4, 19], [10, 19.4, 15.500, 21, 18, 24], [14.500, 30, 11.500, 36, 10.5, 42.5]),
      collar(41.6, 15.6), collar(45, 12.4, 2.6),
    ],
    lines: 'M33.500 25 Q50 29 66.500 25',
  },
}
