import { brightness, darker, mix, readable, rgb, type Hex } from './colour'
import type { Squares, TextureId } from './textures'

/** Everything about how a board looks. The board editor changes exactly these. */
export interface BoardStyle extends Squares {
  name: string
  /** Colours of the last move, a picked-up piece, a premove, and a king in check. */
  last: Hex
  picked: Hex
  pre: Hex
  check: Hex
  /** Dots for legal moves. */
  hint: Hex
  /** Arrows and marked squares: right click, with Shift, with Alt. */
  arrow: Hex
  arrow2: Hex
  arrow3: Hex
  frame: Hex
  /** In hundredths of the board's width. */
  frameWidth: number
  /** Rounding of the corners, in pixels. */
  round: number
  /** Letters and numbers on light and on dark squares. */
  onLight: Hex
  onDark: Hex
  /** Uploaded pictures: one for the whole board, or one for each kind of square. */
  photo?: string
  photoLight?: string
  photoDark?: string
}
export interface Board extends BoardStyle {
  id: string
  group: string
}

const far = (a: Hex, b: Hex) => {
  const [x, y] = [rgb(a), rgb(b)]
  return Math.hypot((x[0] - y[0]) * 0.9, (x[1] - y[1]) * 1.2, (x[2] - y[2]) * 0.7)
}
/** The candidate that stands out most from all the given colours. */
const standsOut = (from: Hex[], against: Hex[]) => from.map((c) => [Math.min(...against.map((a) => far(c, a))), c] as const).sort((a, b) => b[0] - a[0])[0][1]

const MARKS = ['#7fae1a', '#1f8fe0', '#f08a1c', '#e0c200', '#c04fe0', '#12b5a0']

/** Fills in colours that suit the squares. */
export function boardStyle(name: string, light: Hex, dark: Hex, texture: TextureId = 'none', strength = 0.5, more: Partial<BoardStyle> = {}): BoardStyle {
  const last = more.last ?? standsOut(MARKS, [light, dark])
  const night = brightness(light) < 0.16
  return {
    name, light, dark, texture, strength, last,
    picked: night ? mix(last, '#ffffff', 0.15) : darker(last, 0.22),
    pre: standsOut(['#2e74be', '#c0489a', '#e07a1c'], [light, dark, last]),
    check: far('#e02414', dark) < 90 || far('#e02414', light) < 90 ? '#ffffff' : '#e02414',
    hint: brightness(dark) < 0.05 ? '#ffffff' : '#1a1204',
    arrow: standsOut(['#007a6e', '#e87400', '#00a8c8'], [light, dark]),
    arrow2: far('#cf2a18', dark) < 80 ? '#ff8f7a' : '#cf2a18',
    arrow3: far('#2f5fd6', dark) < 80 || far('#2f5fd6', light) < 80 ? '#c46bff' : '#2f5fd6',
    frame: darker(dark, 0.55), frameWidth: 0, round: 6,
    onLight: readable(darker(dark, 0.2), [light], 3.2), onDark: readable(light, [dark], 3.2),
    ...more,
  }
}

const b = (group: string, id: string, ...rest: Parameters<typeof boardStyle>): Board => ({ id, group, ...boardStyle(...rest) })

export const BOARDS: Board[] = [
  b('Classic', 'signature', 'Signature', '#f0e1c6', '#b27c52', 'none', 0, { last: '#ffd21f', picked: '#f0a800', pre: '#3b7dc4', hint: '#1f1206', arrow: '#0b7d72', check: '#dd2a1b', onLight: '#855a37', onDark: '#fff4dd', round: 8 }),
  b('Classic', 'house', 'House gold', '#f3dfa4', '#b98b2f', 'none', 0, { last: '#769e24', picked: '#568014', pre: '#2e74be', hint: '#261b04', arrow: '#007a6e', check: '#e02414', onLight: '#7a5710', onDark: '#ffffff' }),
  b('Classic', 'club', 'Club green', '#ebecd0', '#739552', 'none', 0, { last: '#fff33a', picked: '#f2dc1c', pre: '#d6443a', hint: '#000000', arrow: '#f0930a', check: '#e02414', onLight: '#5f7d42', onDark: '#ffffff', round: 5 }),
  b('Classic', 'tournament', 'Tournament blue', '#e4ebf2', '#6d8db3'),
  b('Classic', 'cocoa', 'Cocoa', '#eed9bb', '#a5734d'),
  b('Classic', 'slate', 'Slate', '#dcdfe4', '#7a828f'),
  b('Classic', 'newspaper', 'Newspaper', '#f7f5ee', '#bdb9ae', 'stripes', 0.4, { frame: '#3a3833', frameWidth: 1 }),

  b('Wood', 'oak', 'Oak', '#ecd0a0', '#a8713c', 'wood', 0.55, { frame: '#5c3717', frameWidth: 3 }),
  b('Wood', 'walnut', 'Walnut', '#d9b285', '#6f4425', 'wood', 0.6, { frame: '#341c0c', frameWidth: 3.5 }),
  b('Wood', 'cherry', 'Cherry', '#f0c9a4', '#9c4b2e', 'wood', 0.5, { frame: '#4c1d10', frameWidth: 3 }),
  b('Wood', 'driftwood', 'Driftwood', '#dcd6ca', '#8f8778', 'planks', 0.6),
  b('Wood', 'ebony', 'Ebony and birch', '#ead9b8', '#4a3a30', 'wood', 0.5, { frame: '#1c130d', frameWidth: 3 }),

  b('Marble', 'carrara', 'White marble', '#f4f3f0', '#a3a9ad', 'marble', 0.6, { frame: '#5c6166', frameWidth: 2.5 }),
  b('Marble', 'jade', 'Jade', '#e2efe2', '#4f8f77', 'marble', 0.55, { frame: '#1f4537', frameWidth: 2.5 }),
  b('Marble', 'rose', 'Rose marble', '#f8e8e4', '#c08682', 'marble', 0.5, { frame: '#6e3b3a', frameWidth: 2.5 }),
  b('Marble', 'onyx', 'Onyx', '#c9c4bb', '#47443f', 'marble', 0.6, { frame: '#b08d3c', frameWidth: 2 }),
  b('Marble', 'lapis', 'Lapis', '#dfe5f2', '#33539c', 'marble', 0.55, { frame: '#c9a13f', frameWidth: 2 }),

  b('Metal', 'steel', 'Steel', '#d5dade', '#7d8892', 'metal', 0.55, { frame: '#3a434b', frameWidth: 2 }),
  b('Metal', 'copper', 'Copper', '#f2c9a6', '#a8623a', 'metal', 0.5, { frame: '#54290f', frameWidth: 2 }),
  b('Metal', 'gunmetal', 'Gunmetal', '#8f99a5', '#4c5561', 'metal', 0.5, { frame: '#1d2229', frameWidth: 2 }),
  b('Metal', 'gilded', 'Gold plate', '#ffe48a', '#c08f1c', 'metal', 0.5, { frame: '#5a3c04', frameWidth: 2.5 }),

  b('Neon', 'arcade', 'Arcade', '#3a2a66', '#1c1338', 'glow', 0.75, { frame: '#ff4fa3', frameWidth: 1, last: '#00c2ff' }),
  b('Neon', 'grid', 'Night grid', '#1d4a5c', '#0c2430', 'glow', 0.7, { frame: '#37e0ff', frameWidth: 1, last: '#ffb300' }),
  b('Neon', 'motherboard', 'Motherboard', '#2f7a55', '#154532', 'circuit', 0.75, { last: '#ffc61a' }),
  b('Neon', 'ultraviolet', 'Ultraviolet', '#7a4be0', '#2d1566', 'bevel', 0.45, { last: '#00d9a6' }),

  b('Nature', 'forest', 'Forest floor', '#d9dfb0', '#5d7a3a', 'leaves', 0.4),
  b('Nature', 'ocean', 'Ocean', '#cfeaf0', '#3f8fa8', 'waves', 0.5),
  b('Nature', 'desert', 'Desert', '#f7e3bd', '#d39a55', 'waves', 0.4),
  b('Nature', 'autumn', 'Autumn', '#f8dfae', '#b8562a', 'leaves', 0.42),
  b('Nature', 'blossom', 'Blossom', '#fdeef2', '#d98aa6', 'leaves', 0.35),
  b('Nature', 'honeycomb', 'Honeycomb', '#ffe9a3', '#d99a1c', 'hex', 0.6),
  b('Nature', 'reptile', 'Reptile', '#d6e3a8', '#5f8a4a', 'scales', 0.55),

  b('Space', 'galaxy', 'Galaxy', '#5b5596', '#262250', 'stars', 0.9, { last: '#ff9f1c' }),
  b('Space', 'moon', 'Moonlight', '#cdd3e0', '#5a6480', 'stars', 0.7),
  b('Space', 'mars', 'Mars', '#f0bd95', '#a3492d', 'cobble', 0.45),
  b('Space', 'nebula', 'Nebula', '#9a6bc4', '#3c2470', 'stars', 0.85, { last: '#1fd0a8' }),

  b('Retro', 'pocket', 'Pocket console', '#c9d59a', '#7a8f4f', 'pixels', 0.35),
  b('Retro', 'sunset', 'Sunset drive', '#ffc9a3', '#a044a0', 'sunset', 0.8, { frame: '#2a0f45', frameWidth: 2 }),
  b('Retro', 'diner', 'Diner floor', '#fff4e6', '#3aa79a', 'bevel', 0.3, { frame: '#c4402f', frameWidth: 2 }),
  b('Retro', 'pixel', 'Pixel meadow', '#cfe89a', '#5fa04a', 'pixels', 0.55),
  b('Retro', 'comic', 'Comic', '#fff3b8', '#ef8b5a', 'dots', 0.45, { frame: '#1d1d1d', frameWidth: 1 }),

  b('Material', 'linen', 'Linen', '#efe6d4', '#b39d7a', 'weave', 0.4),
  b('Material', 'castle', 'Castle wall', '#d8d2c4', '#8a8272', 'bricks', 0.55, { frame: '#3f3a30', frameWidth: 2.5 }),
  b('Material', 'parchment', 'Parchment', '#f4e4bd', '#c9a566', 'paper', 0.6, { frame: '#6a4a1c', frameWidth: 1.5 }),
  b('Material', 'camo', 'Camouflage', '#c6c59a', '#6c7348', 'camo', 0.5),

  b('Piss yellow', 'golden-shower', 'Golden shower', '#fff3a3', '#e3b505', 'drips', 0.7, { frame: '#7a5a00', frameWidth: 2 }),
  b('Piss yellow', 'fizz', 'Fizzy lemon', '#fff8c0', '#f0cd2a', 'bubbles', 0.7),
  b('Piss yellow', 'snow', 'Yellow snow', '#fbfbf4', '#f2dc6a', 'paper', 0.4),
  b('Piss yellow', 'bathroom', 'Bathroom tiles', '#fffdf0', '#ffd54a', 'bevel', 0.3, { frame: '#d9d6c8', frameWidth: 2 }),
  b('Piss yellow', 'dehydrated', 'Dehydrated', '#f3c64a', '#a86a08', 'drips', 0.5),
  b('Collector', 'aurora', 'Aurora', '#c7eee4', '#376c85', 'waves', 0.35),
  b('Collector', 'obsidian', 'Obsidian', '#bfc3cc', '#353944', 'marble', 0.45, { frame: '#17191f', frameWidth: 2 }),
  b('Collector', 'sakura', 'Sakura', '#fff0e8', '#b66e89', 'leaves', 0.3),
  b('Collector', 'royal', 'Royal velvet', '#e7d8ef', '#694a85', 'weave', 0.35, { frame: '#b99a55', frameWidth: 2 }),
  b('Collector', 'glacier', 'Glacier', '#e9f8ff', '#648da9', 'marble', 0.4),
  b('Collector', 'terracotta', 'Terracotta', '#f4dfc6', '#ad6049', 'paper', 0.4),
  b('Collector', 'espresso', 'Espresso', '#e5c9a5', '#65483b', 'wood', 0.45),
  b('Collector', 'blueprint', 'Blueprint', '#b8d8ec', '#365d88', 'circuit', 0.3),
  b('Collector', 'matcha', 'Matcha', '#e5edce', '#79976a', 'paper', 0.35),
  b('Collector', 'porcelain', 'Porcelain', '#faf8f2', '#8d9bb8', 'bevel', 0.25),
  b('Collector', 'carbon', 'Carbon fibre', '#a5adb8', '#444c57', 'weave', 0.5),
  b('Collector', 'coral', 'Coral reef', '#f9e3d4', '#b66d72', 'waves', 0.3),
]
export const BOARD_GROUPS = [...new Set(BOARDS.map((x) => x.group))]
const byId = new Map(BOARDS.map((x) => [x.id, x]))
export const findBoard = (id: string) => byId.get(id)

/** The colourblind-safe setting puts these colours in place of the board's own. */
export const SAFE: BoardStyle = boardStyle('Colourblind-safe', '#ece7dc', '#8f8a80', 'none', 0, {
  last: '#0072b2', picked: '#005496', pre: '#cc79a7', check: '#d55e00', hint: '#261b04', arrow: '#0072b2', arrow2: '#d55e00', arrow3: '#7a4a9c', onLight: '#55514a', onDark: '#ffffff',
})
