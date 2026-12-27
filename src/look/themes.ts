import { darker, lighter, mix, readable, type Hex } from './colour'

/** Two colours and a choice of light or dark. Everything else follows from them. */
export interface ThemeSeed {
  name: string
  dark: boolean
  base: Hex
  accent: Hex
}
export interface Tokens {
  ground: Hex
  panel: Hex
  raised: Hex
  line: Hex
  ink: Hex
  muted: Hex
  gold: Hex
  'gold-lit': Hex
  /** The main button: its fill, the fill under a mouse, and what is written on it. */
  main: Hex
  'main-lit': Hex
  'on-main': Hex
  danger: Hex
}

export function tokensOf({ dark, base, accent }: ThemeSeed): Tokens {
  if (!dark) {
    // Even a dark pick has to become a light page.
    const ground = readable(lighter(base, 0.2), ['#3a3226'], 9.5)
    const panel = lighter(ground, 0.65)
    const raised = darker(ground, 0.075)
    const line = darker(ground, 0.19)
    const on = [ground, panel, raised]
    return filled({
      ground, panel, raised, line,
      ink: readable(mix(base, '#1a1409', 0.88), [...on, line], 9),
      muted: readable(mix(base, '#1a1409', 0.55), on, 5),
      gold: readable(accent, on, 4.6),
      'gold-lit': readable(accent, on, 6),
      danger: readable('#c22a18', on, 4.6),
    })
  }
  const ground = readable(darker(base, 0.1), ['#e8e0d0'], 11.5)
  const panel = lighter(mix(ground, accent, 0.03), 0.045)
  const raised = lighter(mix(ground, accent, 0.05), 0.105)
  const line = lighter(mix(ground, accent, 0.09), 0.19)
  const on = [ground, panel, raised]
  const gold = readable(accent, on, 4.6)
  return filled({
    ground, panel, raised, line,
    ink: lighter(mix(ground, '#ffffff', 0.9), 0.35),
    muted: readable(mix(ground, '#ffffff', 0.62), on, 5),
    gold,
    'gold-lit': lighter(gold, 0.28),
    danger: readable('#ff8a77', on, 4.6),
  })
}

/** In most themes the main button wears the accent, with the page's own colour as its text. */
const filled = (x: Omit<Tokens, 'main' | 'main-lit' | 'on-main'>): Tokens => ({ ...x, main: x.gold, 'main-lit': x['gold-lit'], 'on-main': x.ground })

export interface Theme extends ThemeSeed {
  id: string
  tokens: Tokens
}
const t = (id: string, name: string, dark: boolean, base: Hex, accent: Hex, own?: Tokens): Theme => {
  const seed = { name, dark, base, accent }
  return { id, ...seed, tokens: own ?? tokensOf(seed) }
}

export const THEMES: Theme[] = [
  t('chess-club', 'Chess club', true, '#302e2b', '#a3cf70', { ground: '#302e2b', panel: '#262522', raised: '#403e3a', line: '#55524d', ink: '#f5f5f2', muted: '#c4c2bd', gold: '#a3cf70', 'gold-lit': '#bce28f', danger: '#ff8a77', main: '#5f9a3c', 'main-lit': '#6cab46', 'on-main': '#ffffff' }),
  t('gold', 'Gold', true, '#211f1c', '#f5bf42', { ground: '#211f1c', panel: '#2d2a26', raised: '#3a3631', line: '#4d4841', ink: '#fbf8f2', muted: '#c2baac', gold: '#f5bf42', 'gold-lit': '#ffd672', danger: '#ff8a77', main: '#f5bf42', 'main-lit': '#ffd672', 'on-main': '#211f1c' }),
  t('midnight', 'Midnight', true, '#0e1426', '#6db3ff'),
  t('forest', 'Forest', true, '#0f1a12', '#8fd45a'),
  t('plum', 'Plum', true, '#1b1022', '#e08cff'),
  t('ember', 'Ember', true, '#1d0f0c', '#ff8a4c'),
  t('deep-sea', 'Deep sea', true, '#08191d', '#3fd6c4'),
  t('graphite', 'Graphite', true, '#17181b', '#d8dce4'),
  t('black', 'Pure black', true, '#000000', '#ffc61a'),
  t('arcade', 'Arcade', true, '#120a24', '#ff5fb0'),
  t('coffee', 'Coffee', true, '#1e1511', '#e0a878'),
  t('lemon', 'Lemonade', false, '#fdf6c9', '#a07400'),
  t('paper', 'Paper', false, '#f5efe2', '#9a5a10'),
  t('daylight', 'Daylight', false, '#eef1f5', '#2563c9'),
  t('mint', 'Mint', false, '#e6f4ec', '#0f7a55'),
  t('rose', 'Rose', false, '#fbebee', '#b8315f'),
  t('lavender', 'Lavender', false, '#f0ecfa', '#6a45c9'),
  t('sky', 'Sky', false, '#e4f2fa', '#0b6f9c'),
  t('peach', 'Peach', false, '#fdeee2', '#b84a16'),
]
const byId = new Map(THEMES.map((x) => [x.id, x]))
export const findTheme = (id: string) => byId.get(id)

/* ---------- Backgrounds ---------- */

const tile = (size: number, inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${inside}</svg>`
type Pattern = { name: string; draw: ((c: Tokens) => string) | null }
const DROP = 'M0 -14C3 -6 11 -1 11 7A11 10.5 0 0 1 -11 7C-11 -1 -3 -6 0 -14Z'

/** Quiet enough to read on top of. */
export const BACKGROUNDS: Record<string, Pattern> = {
  none: { name: 'Plain', draw: null },
  drops: { name: 'Drops', draw: (c) => tile(120, `<g fill="${c.panel}"><path transform="translate(30 32)" d="${DROP}"/><path transform="translate(90 92) scale(.7)" d="${DROP}"/></g>`) },
  checks: { name: 'Checks', draw: (c) => tile(96, `<path d="M0 0h48v48h-48zM48 48h48v48h-48z" fill="${c.panel}"/>`) },
  pawns: { name: 'Pawns', draw: (c) => tile(130, `<g fill="${c.panel}">${[[35, 35], [100, 100]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle cy="-11" r="10"/><path d="M-5 -4H5C5 8 14 12 15 22H-15C-14 12 -5 8 -5 -4Z"/></g>`).join('')}</g>`) },
  stars: { name: 'Stars', draw: (c) => tile(160, `<g fill="${c.line}">${[[20, 30, 1.6], [70, 12, 1], [130, 50, 2], [95, 90, 1.2], [30, 110, 1.8], [140, 135, 1.2], [60, 150, 1.4], [110, 20, 0.9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`) },
  waves: { name: 'Waves', draw: (c) => tile(120, `<path d="M0 20q15 -14 30 0t30 0t30 0t30 0M0 80q15 -14 30 0t30 0t30 0t30 0" fill="none" stroke="${c.panel}" stroke-width="7"/>`) },
  stripes: { name: 'Stripes', draw: (c) => tile(60, `<path d="M0 60L60 0M-15 15L15 -15M45 75L75 45" stroke="${c.panel}" stroke-width="15"/>`) },
  hex: { name: 'Honeycomb', draw: (c) => tile(104, `<path d="M26 0L52 15V45L26 60L0 45V15ZM78 0L104 15V45L78 60L52 45V15ZM52 45V45M0 45V75M52 45L52 45M26 60V90L52 105M26 90L0 104M78 60V90L52 104M78 90L104 104" fill="none" stroke="${c.panel}" stroke-width="4"/>`) },
  bubbles: { name: 'Bubbles', draw: (c) => tile(150, `<g fill="none" stroke="${c.raised}" stroke-width="3"><circle cx="35" cy="40" r="17"/><circle cx="105" cy="25" r="8"/><circle cx="120" cy="100" r="22"/><circle cx="50" cy="115" r="10"/><circle cx="80" cy="70" r="5"/></g>`) },
}
