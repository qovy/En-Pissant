import { FONTS } from './fonts'
import { useMemo, type CSSProperties } from 'react'
import type { Color, PieceSymbol } from '../core/types'
import { load, save } from '../storage/local'
import { useSettings } from '../storage/settings'
import { SAFE, type BoardStyle } from './boards'
import { alpha, brightness, contrast, mix, readable } from './colour'
import { getImage, useImages } from './images'
import { boardOf, isOwnId, setOf, themeOf, useLook, type Look } from './look'
import { paletteOf } from './render'
import { findSet, SETS } from './sets'
import { boardSvg } from './textures'
import { BACKGROUNDS } from './themes'

/** Quotes too, so the result is safe between the quotes of a CSS url. */
export const dataUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}`

/** Keeps the last few results, newest last. */
function remember<T>(most: number, make: (key: string) => T) {
  const all = new Map<string, T>()
  return (key: string, now: () => T = () => make(key)): T => {
    let v = all.get(key)
    if (v === undefined) v = now()
    all.delete(key)
    all.set(key, v)
    if (all.size > most) all.delete(all.keys().next().value!)
    return v
  }
}

const drawn = remember<string>(900, () => '')
/** The picture of a piece from one set, in its own colours or in the given one. */
export function setPiece(id: string, color: Color, type: PieceSymbol, tint = ''): string {
  const own = isOwnId(id) ? getImage(`${id}/${color}${type}`) : undefined
  if (own) return own
  // An uploaded set may have gaps. The house set fills them.
  const set = findSet(id) ?? SETS[0]
  return drawn(`${set.id} ${color}${type} ${tint}`, () => dataUrl(set.paint(type, tint ? paletteOf(tint) : set[color])))
}
export const pieceOf = (look: Look, color: Color, type: PieceSymbol) => setPiece(setOf(look, color, type), color, type, color === 'w' ? look.tintWhite : look.tintBlack)

/** Pictures for the pieces as they are set up now. */
export function usePieces() {
  const look = useLook()
  const version = useImages()
  return useMemo(() => (color: Color, type: PieceSymbol) => pieceOf(look, color, type), [look, version])
}

const boards = remember<string>(8, () => '')
export function squaresImage(s: BoardStyle, size = 8): string {
  const [light, dark] = [s.photoLight, s.photoDark].map((id) => id && getImage(id))
  const { texture, strength } = s
  const make = () => dataUrl(boardSvg(s, size, { light, dark }))
  if (light || dark) return boards(JSON.stringify([s.light, s.dark, texture, strength, size, light?.length, dark?.length, s.photoLight, s.photoDark]), make)
  return texture === 'none' || !strength ? '' : boards(JSON.stringify([s.light, s.dark, texture, strength, size]), make)
}

/** What the squares are painted with. */
export function squaresCss(s: BoardStyle, size = 8): CSSProperties {
  const photo = s.photo && getImage(s.photo)
  if (photo) {
    // The two colours lie over the photo as tints, or the squares could not be told apart.
    const [l, d] = [alpha(s.light, 0.45), alpha(s.dark, 0.6)]
    const part = `${200 / size}%`
    return { background: `conic-gradient(${d} 25%, ${l} 0 50%, ${d} 0 75%, ${l} 0) 0 0 / ${part} ${part}, url('${photo}') center / cover` }
  }
  const image = squaresImage(s, size)
  return image ? { background: `url('${image}') 0 0 / 100% 100%` } : { background: `conic-gradient(${s.dark} 25%, ${s.light} 0 50%, ${s.dark} 0 75%, ${s.light} 0) 0 0 / ${200 / size}% ${200 / size}%` }
}

/** Everything a board needs to know about its looks. */
export function useBoardLook() {
  const look = useLook()
  const { safeColours } = useSettings()
  const version = useImages()
  return useMemo(() => {
    const s = safeColours ? SAFE : boardOf(look)
    const frame = look.coords === 'frame' ? Math.max(s.frameWidth, 3.6) : s.frameWidth
    const vars = {
      '--last': alpha(s.last, 0.62), '--picked': alpha(s.picked, 0.8), '--pre': alpha(s.pre, 0.62), '--hint': alpha(s.hint, brightness(s.hint) > 0.5 ? 0.45 : 0.3), '--check': s.check, '--check-soft': alpha(s.check, 0.55),
      '--arrow': s.arrow, '--arrow2': s.arrow2, '--arrow3': s.arrow3, '--mark': alpha(s.arrow, 0.72), '--mark2': alpha(s.arrow2, 0.72), '--mark3': alpha(s.arrow3, 0.72),
      '--on-light': s.onLight, '--on-dark': s.onDark, '--piece': `${look.size}%`, '--speed': `${look.move === 'jump' ? 0 : look.speed}ms`, borderRadius: frame ? Math.max(0, s.round - 3) : s.round,
    } as CSSProperties
    return {
      style: s, vars, squares: squaresCss(s), coords: look.coords, move: look.move, capture: look.capture, mate: look.mate, speed: look.speed,
      frame: { padding: `${frame}cqi`, background: frame ? s.frame : undefined, borderRadius: s.round, '--on-frame': readable(mix(s.frame, '#ffffff', 0.7), [s.frame], 4.5) } as CSSProperties,
      /** Dark pieces need a light edge on squares that are nearly black. */
      rim: brightness(s.dark) < 0.07,
    }
  }, [look, safeColours, version])
}

/* ---------- The page itself ---------- */

const RADII = { xs: 0.125, sm: 0.25, md: 0.375, lg: 0.5, xl: 0.75, '2xl': 1, '3xl': 1.5 }

export function applyLook(look: Look) {
  const root = document.documentElement
  const { dark, tokens } = themeOf(look)
  for (const [k, v] of Object.entries(tokens)) root.style.setProperty(`--color-${k}`, v)
  for (const [k, v] of Object.entries(RADII)) root.style.setProperty(`--radius-${k}`, `${(v * look.corners) / 100}rem`)
  root.style.setProperty('--board-scale', String(look.boardSize / 100))
  const font = FONTS[look.font]
  root.style.setProperty('--font-display', font.display)
  root.style.setProperty('--font-sans', font.text)
  root.style.setProperty('--display-weight', String(font.weight))
  root.style.setProperty('--display-tight', `${font.tight}em`)
  root.style.fontSize = look.text === 100 ? '' : `${look.text}%`
  root.style.background = tokens.ground
  root.style.colorScheme = dark ? 'dark' : 'light'
  root.dataset.theme = dark ? 'dark' : 'light'
  root.dataset.panel = look.panel
  root.toggleAttribute('data-backdrop', !!BACKGROUNDS[look.back]?.draw || isOwnId(look.back))
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tokens.ground)
  const photo = isOwnId(look.back) && getImage(look.back)
  const pattern = BACKGROUNDS[look.back]?.draw
  document.body.style.background = photo
    ? `linear-gradient(${alpha(tokens.ground, look.dim / 100)} 0 0), url('${photo}') center / cover`
    : pattern
      ? `url('${dataUrl(pattern(tokens))}')`
      : ''
  // The page itself reads this before the app has loaded, so a light theme does not flash dark first.
  const paint = `${tokens.ground} ${dark ? 'dark' : 'light'}`
  if (load('paint') !== paint) save('paint', paint)
}

/** A warning for the editor when a choice makes the board hard to use. */
export function troubleWith(s: BoardStyle): string | null {
  if (s.photo || (s.photoLight && s.photoDark)) return null
  if (contrast(s.light, s.dark) < 1.35) return 'The light and dark squares look almost the same. The board will be hard to read.'
  if (brightness(s.light) < brightness(s.dark)) return 'The light squares are darker than the dark ones, so the board looks turned around.'
  return null
}
