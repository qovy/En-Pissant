/** Original character parts, drawn for En Pissant. Everything lives in a 100 by 100 box. */

export interface Part {
  name: string
  /** SVG markup. `BODY`, `DARK` and `LIGHT` are swapped for the character's own colours. */
  svg: string
}

const INK = '#2a1c0a'
const line = (d: string, w = 3.5) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const shape = (d: string, fill: string, w = 3) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`
const dot = (x: number, y: number, r: number, fill = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const oval = (x: number, y: number, rx: number, ry: number, fill: string, w = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`

/** The body outline, and its shaded right side. Hats sit at the top, near y 30. */
const body = (name: string, d: string): Part => ({
  name,
  svg: `<path d="${d}" fill="BODY" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
})

export const BODIES = {
  drop: body('Droplet', 'M50 19 C54 30 80 42 80 68 C80 90 74 104 74 106 H26 C26 104 20 90 20 68 C20 42 46 30 50 19 Z'),
  round: body('Round', 'M50 27 C72 27 84 43 84 64 V106 H16 V64 C16 43 28 27 50 27 Z'),
  block: body('Square', 'M31 28 H69 Q79 28 79 38 V106 H21 V38 Q21 28 31 28 Z'),
  spiky: body('Spiky', 'M20 106 V62 L11 51 L22 47 L19 33 L33 36 L38 23 L50 31 L62 23 L67 36 L81 33 L78 47 L89 51 L80 62 V106 Z'),
  cat: body('Cat', 'M24 20 L38 32 Q50 27 62 32 L76 20 L80 50 C84 74 82 92 84 106 H16 C18 92 16 74 20 50 Z'),
  bell: body('Bell', 'M50 26 C66 26 72 40 73 56 C74 74 86 80 90 106 H10 C14 80 26 74 27 56 C28 40 34 26 50 26 Z'),
  cloud: body('Fluffy', 'M36 32 C42 22 60 22 65 32 C78 30 85 44 78 53 C90 60 88 76 80 80 C88 88 86 100 84 106 H16 C14 100 12 88 20 80 C12 76 10 60 22 53 C15 44 22 30 36 32 Z'),
} satisfies Record<string, Part>

export const EYES = {
  dots: { name: 'Dots', svg: dot(39, 55, 4.2) + dot(61, 55, 4.2) },
  wide: { name: 'Wide', svg: oval(38, 54, 8.5, 9.5, '#fff') + oval(62, 54, 8.5, 9.5, '#fff') + dot(39.5, 55, 4) + dot(60.5, 55, 4) },
  sleepy: { name: 'Sleepy', svg: line('M31 55 Q38 61 45 55') + line('M55 55 Q62 61 69 55') },
  happy: { name: 'Happy', svg: line('M31 57 Q38 48 45 57') + line('M55 57 Q62 48 69 57') },
  angry: { name: 'Fierce', svg: dot(39, 57, 4.2) + dot(61, 57, 4.2) + line('M30 46 L45 51', 4) + line('M70 46 L55 51', 4) },
  side: { name: 'Sly', svg: oval(38, 55, 8.5, 6.5, '#fff') + oval(62, 55, 8.5, 6.5, '#fff') + dot(42.5, 55.5, 3.6) + dot(66.5, 55.5, 3.6) + line('M29 50 H47', 4) + line('M53 50 H71', 4) },
  wink: { name: 'Wink', svg: dot(39, 55, 4.4) + line('M55 56 Q62 50 69 56') },
  lashes: { name: 'Lashes', svg: dot(39, 56, 4.4) + dot(61, 56, 4.4) + line('M31 52 Q35 47 42 48 M69 52 Q65 47 58 48 M31 52 L27 49 M69 52 L73 49', 2.8) },
  robot: { name: 'Robot', svg: `<rect x="29" y="47" width="42" height="15" rx="6" fill="${INK}"/>` + dot(41, 54.5, 3.8, '#ffd84d') + dot(59, 54.5, 3.8, '#ffd84d') },
} satisfies Record<string, Part>

export const MOUTHS = {
  smile: { name: 'Smile', svg: line('M40 70 Q50 79 60 70') },
  grin: { name: 'Grin', svg: shape('M37 68 H63 Q61 82 50 82 T37 68 Z', '#fff') + line('M39 74 H61', 2) },
  flat: { name: 'Serious', svg: line('M42 73 H58') },
  frown: { name: 'Grumpy', svg: line('M40 76 Q50 68 60 76') },
  smirk: { name: 'Smirk', svg: line('M42 74 Q54 77 61 68') },
  open: { name: 'Amazed', svg: oval(50, 74, 5.5, 7, '#8d2f25') },
  beak: { name: 'Beak', svg: shape('M35 69 Q50 60 65 69 Q50 83 35 69 Z', '#ff9d2e') + line('M36 69 Q50 73 64 69', 2.2) },
  fangs: { name: 'Fangs', svg: line('M39 70 Q50 76 61 70') + shape('M42 72 L44.5 79 L47 73.5 Z', '#fff', 1.8) + shape('M58 72 L55.5 79 L53 73.5 Z', '#fff', 1.8) },
  tongue: { name: 'Cheeky', svg: shape('M50 73 H58 V79 Q54 85 50 79 Z', '#f0707a', 2.2) + line('M39 70 Q50 77 61 71') },
} satisfies Record<string, Part>

export const HATS = {
  none: { name: 'Nothing', svg: '' },
  crown: { name: 'Crown', svg: shape('M29 34 L25 11 L39 21 L50 7 L61 21 L75 11 L71 34 Z', '#ffc61a') + dot(50, 25, 3.4, '#d8402f') },
  pirate: { name: 'Pirate hat', svg: shape('M14 34 Q24 8 50 10 Q76 8 86 34 Q50 24 14 34 Z', '#31302f') + dot(50, 19, 4.2, '#fff') + `<path d="M43 26 L57 29 M57 26 L43 29" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` },
  wizard: { name: 'Pointed hat', svg: shape('M28 33 L55 0 L70 33 Z', '#5a4fb0') + shape('M16 35 Q50 24 84 35 Q50 44 16 35 Z', '#473d94') + dot(51, 19, 2.6, '#ffd84d') },
  cap: { name: 'Cap', svg: shape('M26 35 Q27 13 50 13 Q73 13 74 35 Z', '#d8402f') + shape('M50 30 H88 Q88 37 78 37 H50 Z', '#a92c1f') },
  bowler: { name: 'Bowler', svg: shape('M29 32 Q29 10 50 10 Q71 10 71 32 Z', '#4a3a2c') + shape('M17 32 Q50 27 83 32 Q82 38 50 38 T17 32 Z', '#362a1f') },
  chef: { name: 'Chef hat', svg: shape('M32 35 V24 C18 22 22 6 36 9 C41 0 59 0 64 9 C78 6 82 22 68 24 V35 Z', '#fff') + line('M33 29 H67', 2) },
  bun: { name: 'Bun', svg: `${oval(50, 13, 12, 11, '#d9d4cc')}${shape('M21 47 C19 24 34 20 50 20 S81 24 79 47 C70 34 60 31 50 31 S30 34 21 47 Z', '#d9d4cc')}` },
  curls: { name: 'Curls', svg: shape('M20 48 C10 40 15 27 25 27 C24 14 40 10 46 17 C54 8 70 12 70 23 C84 21 90 38 80 48 C76 38 66 33 50 33 S24 38 20 48 Z', '#7b3f1d') },
  helmet: { name: 'Helmet', svg: shape('M22 46 C20 20 34 14 50 14 S80 20 78 46 H64 V38 H36 V46 Z', '#aab3bd') + shape('M46 14 C46 4 58 0 68 5 C62 7 56 10 54 15 Z', '#d8402f') },
  beanie: { name: 'Beanie', svg: dot(50, 9, 6, '#fff') + shape('M25 34 Q25 12 50 12 T75 34 Z', '#2c8f86') + shape('M22 30 H78 V39 H22 Z', '#227068') },
  top: { name: 'Top hat', svg: shape('M32 30 L30 2 H70 L68 30 Z', '#2f2a33') + `<path d="M32 21 H68 L67.500 28 H32.500 Z" fill="#c23a2c"/>` + shape('M16 31 H84 Q84 37 76 37 H24 Q16 37 16 31 Z', '#2f2a33') },
  nurse: { name: 'Nurse cap', svg: shape('M27 33 L23 14 Q50 5 77 14 L73 33 Q50 26 27 33 Z', '#fff') + `<path d="M50 11 C52 15 56 18 56 21.500 A6 5.500 0 0 1 44 21.500 C44 18 48 15 50 11 Z" fill="#ffc61a" stroke="${INK}" stroke-width="1.500"/>` },
  sleuth: { name: 'Detective hat', svg: shape('M27 33 Q28 9 50 9 T73 33 Z', '#a7794a') + line('M50 9 V31 M36 15 Q40 24 39 32 M64 15 Q60 24 61 32', 2) + shape('M13 36 Q28 26 50 31 Q72 26 87 36 Q50 41 13 36 Z', '#86592f') },
  cowboy: { name: 'Cowboy hat', svg: shape('M31 32 C31 6 42 8 50 13 C58 8 69 6 69 32 Z', '#c98a3c') + shape('M9 25 Q24 37 50 31 Q76 37 91 25 Q82 42 50 41 Q18 42 9 25 Z', '#a96d27') },
  pharaoh: { name: 'Headdress', svg: shape('M50 12 C74 12 80 28 84 62 L87 84 H73 L74 44 Q50 28 26 44 L27 84 H13 L16 62 C20 28 26 12 50 12 Z', '#2f6fb5') + `<path d="M17 58 L26 56 M15 70 L27 68 M83 58 L74 56 M85 70 L73 68 M36 15 L32 37 M64 15 L68 37" stroke="#ffc61a" stroke-width="4"/>` + dot(50, 26, 4.5, '#ffc61a') },
  plunger: { name: 'Plunger', svg: shape('M47 3 H53 V22 H47 Z', '#c98a3c') + shape('M29 35 Q30 20 50 20 T71 35 Z', '#c23a2c') },
  halo: { name: 'Halo', svg: `<ellipse cx="50" cy="11" rx="20" ry="6" fill="none" stroke="${INK}" stroke-width="7.500"/><ellipse cx="50" cy="11" rx="20" ry="6" fill="none" stroke="#ffd84d" stroke-width="3.500"/>` },
  horns: { name: 'Horns', svg: shape('M28 38 C14 34 13 18 19 8 C23 20 30 24 38 30 Z', '#f3e6c4') + shape('M72 38 C86 34 87 18 81 8 C77 20 70 24 62 30 Z', '#f3e6c4') },
  antenna: { name: 'Antenna', svg: line('M50 28 V11', 4) + dot(50, 9, 6.5, INK) + dot(50, 9, 4, '#ff5b45') },
  hood: { name: 'Hood', svg: shape('M50 9 C78 12 88 44 88 78 Q90 96 92 106 H76 C82 76 78 42 50 38 C22 42 18 76 24 106 H8 Q10 96 12 78 C12 44 22 12 50 9 Z', '#7d5a35') },
} satisfies Record<string, Part>

export const EXTRAS = {
  none: { name: 'Nothing', svg: '' },
  glasses: { name: 'Glasses', svg: `<g fill="rgb(255 255 255 / .35)" stroke="${INK}" stroke-width="3"><circle cx="38" cy="55" r="10.500"/><circle cx="62" cy="55" r="10.500"/></g>` + line('M48.500 54 Q50 52 51.500 54', 3) },
  monocle: { name: 'Monocle', svg: `<circle cx="62" cy="55" r="11" fill="rgb(255 255 255 / .3)" stroke="#c99200" stroke-width="3.500"/><path d="M70 63 Q76 74 72 88" fill="none" stroke="#c99200" stroke-width="2"/>` },
  moustache: { name: 'Moustache', svg: shape('M50 66 C44 60 34 62 28 71 C36 74 45 74 50 69 C55 74 64 74 72 71 C66 62 56 60 50 66 Z', '#5b3a1c', 2.5) },
  beard: { name: 'Beard', svg: `<path d="M22 60 C24 82 32 98 50 101 C68 98 76 82 78 60 C72 70 66 66 50 66 S28 70 22 60 Z M40 71 Q50 67 60 71 Q58 80 50 80 T40 71 Z" fill-rule="evenodd" fill="#e8e2d6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` },
  patch: { name: 'Eyepatch', svg: line('M22 40 L78 52', 3) + shape('M52 47 L72 50 Q72 65 61 65 T52 47 Z', '#2a2320') },
  scarf: { name: 'Scarf', svg: shape('M20 83 Q50 95 80 83 L82 93 Q50 105 18 93 Z', '#d8402f') + shape('M60 91 L73 89 L75 108 H61 Z', '#a92c1f') },
  blush: { name: 'Rosy cheeks', svg: `<g fill="#f0584a" opacity=".45"><ellipse cx="29" cy="66" rx="6.500" ry="4.500"/><ellipse cx="71" cy="66" rx="6.500" ry="4.500"/></g>` },
  freckles: { name: 'Freckles', svg: [[28, 65], [33, 68], [27, 70], [72, 65], [67, 68], [73, 70]].map(([x, y]) => dot(x, y, 1.5, '#8a5320')).join('') },
  bowtie: { name: 'Bow tie', svg: shape('M50 91 L34 83 V99 Z M50 91 L66 83 V99 Z', '#c23a2c') + dot(50, 91, 4) },
  whiskers: { name: 'Whiskers', svg: line('M8 62 L25 66 M7 73 L25 71 M92 62 L75 66 M93 73 L75 71', 2.2) + shape('M46 63 H54 L50 68 Z', '#f0707a', 2) },
  pearls: { name: 'Necklace', svg: [[24, 86], [33, 91], [42, 94], [51, 95], [60, 94], [69, 91], [77, 86]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.600" fill="#fff8ea" stroke="${INK}" stroke-width="2"/>`).join('') },
} satisfies Record<string, Part>

export const COLOURS = ['#ffc61a', '#ff9d2e', '#f2715a', '#ef8fb1', '#a783d9', '#6f8fe0', '#5cb9dc', '#4fb89a', '#8fbf4d', '#d8b07a', '#a9764a', '#c3c7cc', '#f6ead0']
export const BACKDROPS = ['#4b3b12', '#5b2a22', '#54274a', '#2f2d5c', '#1e4358', '#1f4a3c', '#3d4a1e', '#3a332a', '#e8cf86', '#e9b7a0', '#a9cbd6', '#b9cf9f']

export interface AvatarSpec {
  body: keyof typeof BODIES
  eyes: keyof typeof EYES
  mouth: keyof typeof MOUTHS
  hat: keyof typeof HATS
  extra: keyof typeof EXTRAS
  colour: string
  backdrop: string
}

export function avatarSvg(a: AvatarSpec): string {
  const part = <T extends Record<string, Part>>(set: T, key: keyof T) => set[key] ?? Object.values(set)[0]
  const colour = /^#[0-9a-f]{6}$/i.test(a.colour) ? a.colour : COLOURS[0]
  const backdrop = /^#[0-9a-f]{6}$/i.test(a.backdrop) ? a.backdrop : BACKDROPS[0]
  const b = part(BODIES, a.body).svg.replace('BODY', colour)
  const outline = /d="([^"]+)"/.exec(b)![1]
  // A long beard or a hood sits behind the mouth and hat, everything else in reading order.
  const under = a.extra === 'beard'
  const extra = part(EXTRAS, a.extra).svg
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><clipPath id="b"><path d="${outline}"/></clipPath></defs><rect width="100" height="100" fill="${backdrop}"/><circle cx="50" cy="58" r="44" fill="#fff" opacity=".07"/>${b}<path clip-path="url(#b)" d="M66 0 H100 V110 H62 C78 78 78 40 66 0 Z" fill="#000" opacity=".13"/>${under ? extra : ''}${part(EYES, a.eyes).svg}${part(MOUTHS, a.mouth).svg}${under ? '' : extra}${part(HATS, a.hat).svg}</svg>`
}
