import type { Color, PieceSymbol } from '../core/types'

/** Original artwork, drawn for En Pissant. Each piece lives in a 100 by 100 box. */
const FOOT = 'M24 90 V84 Q24 78 31 78 H69 Q76 78 76 84 V90 Z'

interface Shape {
  /** Filled outlines, back to front. */
  body: string[]
  /** Thin lines and dots on top. */
  lines?: string
  dots?: [number, number, number][]
}

const SHAPES: Record<PieceSymbol, Shape> = {
  p: {
    body: [
      'M42 58 C42 67 35 71 32 78 H68 C65 71 58 67 58 58 Z',
      FOOT,
      'M50 25 C52 30 66 34 66 46 A16 14.5 0 0 1 34 46 C34 34 48 30 50 25 Z',
    ],
  },
  r: {
    body: [
      'M36 42 L33 78 H67 L64 42 Z',
      FOOT,
      'M27 17 H37 V24 H45 V17 H55 V24 H63 V17 H73 V35 L66 43 H34 L27 35 Z',
    ],
    lines: 'M34 43 H66',
  },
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
      'M50 8 A6 6 0 1 1 49.9 8 Z',
      'M37 57 H63 Q66 57 66 60 T63 63 H37 Q34 63 34 60 T37 57 Z',
    ],
    lines: 'M58 28 L48 43',
  },
  q: {
    body: [
      'M33 60 L30 78 H70 L67 60 Z',
      FOOT,
      'M31 62 L18 31 L34 43 L38 22 L50 40 L62 22 L66 43 L82 31 L69 62 Z',
      'M18 24 A5 5 0 1 1 17.9 24 Z M38 14 A5 5 0 1 1 37.9 14 Z M62 14 A5 5 0 1 1 61.9 14 Z M82 24 A5 5 0 1 1 81.9 24 Z',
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

export interface PieceColours {
  fill: string
  shade: string
  outline: string
  detail: string
}

const CLASSIC: Record<Color, PieceColours> = {
  w: { fill: '#fffaf0', shade: '#e6d3a3', outline: '#33240c', detail: '#33240c' },
  b: { fill: '#46382a', shade: '#2b2118', outline: '#120c06', detail: '#f0dcae' },
}

export function pieceSvg(type: PieceSymbol, c: PieceColours): string {
  const { body, lines, dots = [] } = SHAPES[type]
  const all = body.join(' ')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><clipPath id="c">${body
    .map((d) => `<path d="${d}"/>`)
    .join('')}</clipPath></defs><path d="${all}" fill="${c.outline}" stroke="${c.outline}" stroke-width="7" stroke-linejoin="round"/>${body
    .map((d) => `<path d="${d}" fill="${c.fill}" stroke="${c.outline}" stroke-width="2.5" stroke-linejoin="round"/>`)
    .join('')}<g clip-path="url(#c)"><path d="M57 0 H100 V100 H57 C64 80 64 30 57 0 Z" fill="${c.shade}" opacity=".75"/></g>${
    lines ? `<path d="${lines}" fill="none" stroke="${c.detail}" stroke-width="3" stroke-linecap="round"/>` : ''
  }${dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.detail}"/>`).join('')}</svg>`
}

const cache = new Map<string, string>()

/** Black pieces shown on the dark app background need a light edge to stay visible. */
const ON_DARK: PieceColours = { fill: '#46382a', shade: '#2b2118', outline: '#cdbd93', detail: '#f0dcae' }

export function pieceUrl(color: Color, type: PieceSymbol, onDark = false): string {
  const colours = onDark && color === 'b' ? ON_DARK : CLASSIC[color]
  const key = color + type + colours.outline
  let url = cache.get(key)
  if (!url) {
    url = `data:image/svg+xml,${encodeURIComponent(pieceSvg(type, colours))}`
    cache.set(key, url)
  }
  return url
}

export const PIECE_NAME: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
}
