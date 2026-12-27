import { FONTS } from './fonts'
import type { Color } from '../core/types'
import { makeStore } from '../storage/store'
import { BOARDS, findBoard, type BoardStyle } from './boards'
import { isHex, type Hex } from './colour'
import { findSet, PIECE_CODES, type PieceCode } from './sets'
import { TEXTURE_IDS } from './textures'
import { BACKGROUNDS, findTheme, THEMES, tokensOf, type ThemeSeed, type Tokens } from './themes'

export const MOVES = { slide: 'Slide', spring: 'Spring', hop: 'Hop', fade: 'Fade', zoom: 'Pop', jump: 'No animation' } as const
export const CAPTURES = { none: 'None', splash: 'Splash', shatter: 'Shatter', smoke: 'Smoke', sparks: 'Sparks', confetti: 'Confetti', pixels: 'Pixels', ripple: 'Ripple', hearts: 'Hearts' } as const
export const MATES = { none: 'None', flood: 'Golden flood', topple: 'King falls', fireworks: 'Fireworks', confetti: 'Confetti', shockwave: 'Shockwave', lightning: 'Lightning', spotlight: 'Spotlight' } as const
export const SOUNDS = { drip: 'House', wood: 'Wood', stone: 'Stone', glass: 'Glass', soft: 'Soft', arcade: 'Arcade', space: 'Space', drums: 'Drums', keys: 'Typewriter', throne: 'Throne room' } as const
export const COORDS = { corner: 'In the corners', frame: 'On the frame', every: 'Every square' } as const

/** Everything about how the app looks, sounds and moves. */
export interface Look {
  white: string
  black: string
  /** Pieces taken from another set. */
  mix: Partial<Record<PieceCode, string>>
  /** Own colours in place of the set's, or empty. */
  tintWhite: Hex | ''
  tintBlack: Hex | ''
  /** Percent of the usual size. */
  size: number
  board: string | BoardStyle
  coords: keyof typeof COORDS
  theme: string | ThemeSeed
  /** A pattern, or the id of an uploaded picture. */
  back: string
  /** How much an uploaded background is covered, in percent, so text stays readable. */
  dim: number
  move: keyof typeof MOVES
  /** Milliseconds for one move. */
  speed: number
  capture: keyof typeof CAPTURES
  mate: keyof typeof MATES
  sounds: keyof typeof SOUNDS
  /** Where the panel sits on wide screens. */
  panel: 'right' | 'left'
  /** Percent of the largest size that fits. */
  boardSize: number
  /** Corners of buttons and panels, in percent of the usual rounding. */
  corners: number
  text: number
  font: keyof typeof FONTS
  /** Taken pieces beside the names. */
  taken: boolean
}

/** How the app looked at first. Codes made then only say what differs from this. */
export const FIRST: Partial<Look> = { white: 'house', black: 'house', board: 'house' }

const EARLY: Partial<Look> = { white: 'signature', black: 'signature', capture: 'splash', mate: 'flood', sounds: 'drip' }
/** And the gold look that came after it. */
export const GOLD: Partial<Look> = { ...EARLY, board: 'signature', theme: 'gold', corners: 100, font: 'clean' }

/** The first green look, still with the drawn pieces. */
export const GREEN: Partial<Look> = { ...EARLY }

export const DEFAULT: Look = {
  white: 'staunton', black: 'staunton', mix: {}, tintWhite: '', tintBlack: '', size: 100, board: 'club', coords: 'corner', theme: 'chess-club', back: 'none', dim: 75,
  move: 'slide', speed: 170, capture: 'none', mate: 'topple', sounds: 'wood', panel: 'right', boardSize: 100, corners: 60, text: 100, font: 'classic', taken: true,
}

/* Whatever comes in, from storage, a code or a file, goes through these. Values end up in styles and pictures. */
type Raw = Record<string, unknown>
const obj = (x: unknown): Raw => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Raw) : {})
const num = (x: unknown, least: number, most: number, or: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(most, Math.max(least, x)) : or)
const hexOr = (x: unknown, or: Hex): Hex => (isHex(x) ? x : or)
const key = <T extends object>(x: unknown, of: T, or: keyof T): keyof T => (typeof x === 'string' && Object.hasOwn(of, x) ? (x as keyof T) : or)
/** Ids of things people uploaded. */
export const isOwnId = (x: unknown): x is string => typeof x === 'string' && /^my-[a-z0-9]{1,24}$/.test(x)
export const newId = () => `my-${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`
export const cleanName = (x: unknown, or: string) => (typeof x === 'string' && x.replace(/\p{C}/gu, '').trim().slice(0, 40)) || or
const setId = (x: unknown, or: string) => (typeof x === 'string' && (findSet(x) || isOwnId(x)) ? x : or)

export function readBoard(x: unknown): BoardStyle {
  const r = obj(x)
  const d = BOARDS[0]
  const photos: Partial<BoardStyle> = {}
  for (const k of ['photo', 'photoLight', 'photoDark'] as const) if (isOwnId(r[k])) photos[k] = r[k]
  return {
    name: cleanName(r.name, 'My board'),
    light: hexOr(r.light, d.light), dark: hexOr(r.dark, d.dark), texture: TEXTURE_IDS.find((t) => t === r.texture) ?? 'none', strength: num(r.strength, 0, 1, 0.5),
    last: hexOr(r.last, d.last), picked: hexOr(r.picked, d.picked), pre: hexOr(r.pre, d.pre), check: hexOr(r.check, d.check), hint: hexOr(r.hint, d.hint),
    arrow: hexOr(r.arrow, d.arrow), arrow2: hexOr(r.arrow2, d.arrow2), arrow3: hexOr(r.arrow3, d.arrow3),
    frame: hexOr(r.frame, d.frame), frameWidth: num(r.frameWidth, 0, 6, 0), round: num(r.round, 0, 28, 6), onLight: hexOr(r.onLight, d.onLight), onDark: hexOr(r.onDark, d.onDark),
    ...photos,
  }
}
export const readTheme = (x: unknown): ThemeSeed => {
  const r = obj(x)
  return { name: cleanName(r.name, 'My theme'), dark: r.dark !== false, base: hexOr(r.base, '#17130b'), accent: hexOr(r.accent, '#ffc61a') }
}

export function readLook(x: unknown): Look {
  const r = obj(x)
  const d = DEFAULT
  const mix: Look['mix'] = {}
  for (const c of PIECE_CODES) {
    const id = setId(obj(r.mix)[c], '')
    if (id) mix[c] = id
  }
  return {
    white: setId(r.white, d.white), black: setId(r.black, d.black), mix,
    tintWhite: isHex(r.tintWhite) ? r.tintWhite : '', tintBlack: isHex(r.tintBlack) ? r.tintBlack : '',
    size: num(r.size, 70, 115, d.size),
    board: typeof r.board === 'string' ? (findBoard(r.board) ? r.board : d.board) : r.board ? readBoard(r.board) : d.board,
    coords: key(r.coords, COORDS, d.coords),
    theme: typeof r.theme === 'string' ? (findTheme(r.theme) ? r.theme : d.theme) : r.theme ? readTheme(r.theme) : d.theme,
    back: typeof r.back === 'string' && (Object.hasOwn(BACKGROUNDS, r.back) || isOwnId(r.back)) ? r.back : d.back,
    dim: num(r.dim, 0, 95, d.dim),
    move: key(r.move, MOVES, d.move), speed: num(r.speed, 60, 600, d.speed), capture: key(r.capture, CAPTURES, d.capture), mate: key(r.mate, MATES, d.mate), sounds: key(r.sounds, SOUNDS, d.sounds),
    panel: r.panel === 'left' ? 'left' : 'right', boardSize: num(r.boardSize, 60, 100, d.boardSize), corners: num(r.corners, 0, 160, d.corners), text: num(r.text, 90, 125, d.text), font: key(r.font, FONTS, d.font), taken: r.taken !== false,
  }
}

export interface Preset {
  id: string
  name: string
  look: Look
}
/** A piece set of the person's own. Its pictures are kept apart, under `id/wk` and so on. */
export interface OwnSet {
  id: string
  name: string
}
export interface Picture extends OwnSet {
  use: 'back' | 'board'
}
export interface Closet {
  /** Which usual look this was saved under. */
  v: 4
  look: Look
  presets: Preset[]
  boards: BoardStyle[]
  themes: ThemeSeed[]
  sets: OwnSet[]
  pictures: Picture[]
}

/** Whoever still has the old usual look gets the new one. Anything they chose themselves stays. */
const renewed = (look: Look): Look => ([GREEN, GOLD].some((old) => JSON.stringify(look) === JSON.stringify({ ...DEFAULT, ...old })) ? DEFAULT : look)

const list = <T>(x: unknown, read: (r: Raw) => T | null): T[] => (Array.isArray(x) ? x.map((r) => read(obj(r))).filter((r): r is T & {} => r !== null) : [])
export const readCloset = (x: unknown): Closet => {
  const r = obj(x)
  return {
    v: 4,
    look: x && r.v !== 4 ? renewed(readLook(r.look)) : readLook(r.look),
    presets: list(r.presets, (p) => (isOwnId(p.id) ? { id: p.id, name: cleanName(p.name, 'My style'), look: readLook(p.look) } : null)),
    boards: list(r.boards, readBoard),
    themes: list(r.themes, readTheme),
    sets: list(r.sets, (s) => (isOwnId(s.id) ? { id: s.id, name: cleanName(s.name, 'My pieces') } : null)),
    pictures: list(r.pictures, (s) => (isOwnId(s.id) ? { id: s.id, name: cleanName(s.name, 'Picture'), use: s.use === 'board' ? 'board' : 'back' } : null)),
  }
}

const store = makeStore('style', readCloset)
export const getCloset = store.get
export const useCloset = store.use
export const updateCloset = store.update
export const getLook = () => store.get().look
export const useLook = () => store.use().look

/** Earlier looks, so any change can be taken back. */
let past: Look[] = []
let lastKey = ''
let lastAt = 0
export const canUndo = () => past.length > 0
export function setLook(change: Partial<Look>) {
  // Dragging a slider is one change, not fifty.
  const k = Object.keys(change).join()
  const now = Date.now()
  if (k !== lastKey || now - lastAt > 1200) past = [...past.slice(-49), getLook()]
  lastKey = k
  lastAt = now
  store.update((c) => ({ ...c, look: { ...c.look, ...change } }))
}
export function undoLook() {
  const look = past.at(-1)
  if (!look) return
  past = past.slice(0, -1)
  lastKey = ''
  store.update((c) => ({ ...c, look }))
}

/** Board pictures that no board uses any more. Checked when the app starts, when nothing can be undone. */
export function unusedPictures(c: Closet): string[] {
  const used = JSON.stringify([c.look, c.presets, c.boards])
  return c.pictures.filter((p) => p.use === 'board' && !used.includes(`"${p.id}"`)).map((p) => p.id)
}

export const boardOf = (look: Look): BoardStyle => (typeof look.board === 'string' ? (findBoard(look.board) ?? BOARDS[0]) : look.board)
export const themeOf = (look: Look): { dark: boolean; tokens: Tokens } => {
  if (typeof look.theme === 'string') return findTheme(look.theme) ?? THEMES[0]
  return { dark: look.theme.dark, tokens: tokensOf(look.theme) }
}
/** The set a piece is taken from. */
export const setOf = (look: Look, color: Color, type: string) => look.mix[`${color}${type}` as PieceCode] ?? (color === 'w' ? look.white : look.black)
