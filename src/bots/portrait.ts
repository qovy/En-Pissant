import { brightness, darker, lighter, mix, type Hex } from '../look/colour'

/**
 * Portraits of people, drawn for En Pissant. Every picture is built from parts in a 200 by 200 box:
 * the light comes from the upper left, and the face looks straight at you.
 */

type Named<T> = Record<string, { name: string } & T>
const named = <T extends Named<object>>(t: T) => t

export const SKINS: Hex[] = ['#f7d9c4', '#f0c3a2', '#e2ab84', '#cf9468', '#b0764b', '#8d5a38', '#6b4229', '#4b2e1e']
export const HAIR_COLOURS: Hex[] = ['#1d1a1c', '#38261d', '#5f3c25', '#8f5c30', '#c08a45', '#e2bd74', '#b14a24', '#7d7a7b', '#c9c6c3', '#f0ede8', '#a83e5b', '#3f6d8f']
export const CLOTHES: Hex[] = ['#1f2937', '#2f4a6d', '#3b6ea5', '#2f7f86', '#3f7350', '#7d8a45', '#e3a72b', '#d0702f', '#b03a35', '#8d3a5e', '#6a4c93', '#8a6a4b', '#d9cfbd', '#f0eee9', '#6e7681']
export const BACKDROPS: Hex[] = ['#2b3a55', '#23484d', '#2f4b3a', '#5a4320', '#5c2f2a', '#4b2c4d', '#3b3a40', '#c9a45c', '#d69a7c', '#8fb3c4', '#a3b88c', '#b9a5c9']

/** Half widths at the cheeks, the jaw and the chin, and how far down the chin reaches. */
export const FACES = named({
  oval: { name: 'Oval', cheek: 38, jaw: 30, chin: 12, end: 140 },
  round: { name: 'Round', cheek: 41, jaw: 36, chin: 15, end: 136 },
  square: { name: 'Square', cheek: 39, jaw: 37, chin: 20, end: 139 },
  long: { name: 'Long', cheek: 35, jaw: 29, chin: 12, end: 146 },
  heart: { name: 'Heart', cheek: 40, jaw: 27, chin: 8, end: 140 },
  young: { name: 'Young', cheek: 42, jaw: 36, chin: 13, end: 133 },
})
type Face = (typeof FACES)[keyof typeof FACES]

export const AGES = named({ young: { name: 'Young' }, adult: { name: 'Grown up' }, older: { name: 'Older' } })

/** How far the eyes are open, where they look, and the brows: inner end, outer end and arch. */
export const EYES = named({
  calm: { name: 'Calm', open: 7, dx: 0, brow: [74, 74, 4] },
  bright: { name: 'Bright', open: 9.5, dx: 0, brow: [69, 71, 5] },
  kind: { name: 'Kind', open: 0, dx: 0, brow: [72, 74, 5] },
  sleepy: { name: 'Sleepy', open: 4, dx: 0, brow: [73, 75, 3] },
  sly: { name: 'Sly', open: 5.5, dx: 3.6, brow: [75, 70, 3] },
  stern: { name: 'Stern', open: 6, dx: 0, brow: [79, 72, 2] },
  worried: { name: 'Worried', open: 8.5, dx: 0, brow: [68, 75, 2] },
  wink: { name: 'Wink', open: 7.5, dx: 0, brow: [73, 73, 5] },
  lashes: { name: 'Long lashes', open: 8, dx: 0, brow: [73, 72, 6] },
})

export const NOSES = named({
  small: { name: 'Small', w: 6.5, y: 107 },
  straight: { name: 'Straight', w: 8, y: 110 },
  broad: { name: 'Broad', w: 11, y: 109 },
  long: { name: 'Long', w: 8.5, y: 113 },
  hooked: { name: 'Hooked', w: 9.5, y: 113 },
})

export const MOUTHS = named({
  smile: { name: 'Smile' }, grin: { name: 'Grin' }, laugh: { name: 'Laughing' }, serious: { name: 'Serious' },
  smirk: { name: 'Smirk' }, frown: { name: 'Grumpy' }, open: { name: 'Amazed' }, red: { name: 'Lipstick' },
})

export const HAIR = named({
  bald: { name: 'None' }, buzz: { name: 'Buzz cut' }, short: { name: 'Short' }, parted: { name: 'Side parting' }, quiff: { name: 'Quiff' },
  slick: { name: 'Combed back' }, messy: { name: 'Messy' }, curly: { name: 'Curly' }, thinning: { name: 'Thinning' }, afro: { name: 'Afro' },
  bob: { name: 'Bob' }, fringe: { name: 'Fringe' }, long: { name: 'Long' }, wavy: { name: 'Waves' }, bun: { name: 'Bun' }, tail: { name: 'Ponytail' },
  braids: { name: 'Braids' }, puffs: { name: 'Two buns' }, wild: { name: 'Wild' }, tonsure: { name: 'Monk’s crown' },
})

export const BEARDS = named({
  none: { name: 'None' }, stubble: { name: 'Stubble' }, moustache: { name: 'Moustache' }, handlebar: { name: 'Handlebar' },
  goatee: { name: 'Goatee' }, full: { name: 'Full beard' }, long: { name: 'Long beard' },
})

export const HATS = named({
  none: { name: 'None' }, cap: { name: 'Cap' }, flat: { name: 'Flat cap' }, beanie: { name: 'Woolly hat' }, beret: { name: 'Beret' },
  bowler: { name: 'Bowler' }, top: { name: 'Top hat' }, fedora: { name: 'Fedora' }, cowboy: { name: 'Cowboy hat' }, straw: { name: 'Straw hat' },
  pirate: { name: 'Pirate hat' }, crown: { name: 'Crown' }, tiara: { name: 'Tiara' }, chef: { name: 'Chef’s hat' }, nurse: { name: 'Nurse’s cap' },
  hard: { name: 'Hard hat' }, helmet: { name: 'Knight’s helmet' }, officer: { name: 'Officer’s cap' }, hood: { name: 'Hood' }, scarf: { name: 'Headscarf' }, nemes: { name: 'Pharaoh’s headdress' },
})

export const OUTFITS = named({
  tee: { name: 'T-shirt' }, shirt: { name: 'Shirt' }, jumper: { name: 'Jumper' }, polo: { name: 'Roll neck' }, hoodie: { name: 'Hoodie' },
  overalls: { name: 'Overalls' }, suit: { name: 'Suit' }, waistcoat: { name: 'Waistcoat' }, coat: { name: 'Long coat' }, lab: { name: 'White coat' },
  scrubs: { name: 'Scrubs' }, habit: { name: 'Robe' }, armour: { name: 'Armour' }, uniform: { name: 'Uniform' }, gown: { name: 'Evening gown' }, royal: { name: 'Royal robe' }, track: { name: 'Track jacket' },
})

export const EXTRAS = named({
  none: { name: 'None' }, round: { name: 'Round glasses' }, square: { name: 'Square glasses' }, half: { name: 'Reading glasses' }, monocle: { name: 'Monocle' }, patch: { name: 'Eyepatch' },
  freckles: { name: 'Freckles' }, earrings: { name: 'Earrings' }, pearls: { name: 'Pearls' }, scarf: { name: 'Scarf' }, bow: { name: 'Bow tie' }, whistle: { name: 'Whistle' },
  stethoscope: { name: 'Stethoscope' }, medal: { name: 'Medal' }, goggles: { name: 'Goggles' },
})

export interface AvatarSpec {
  face: keyof typeof FACES
  age: keyof typeof AGES
  skin: Hex
  hair: keyof typeof HAIR
  hairColour: Hex
  eyes: keyof typeof EYES
  nose: keyof typeof NOSES
  mouth: keyof typeof MOUTHS
  beard: keyof typeof BEARDS
  hat: keyof typeof HATS
  outfit: keyof typeof OUTFITS
  colour: Hex
  extra: keyof typeof EXTRAS
  backdrop: Hex
}

/* ---------- Tools ---------- */

/** Mirrors "x y" pairs written for the left half: a path and its reflection. */
const both = (part: (x: (n: number) => number, s: 1 | -1) => string) => part((n) => n, 1) + part((n) => 200 - n, -1)
const stroke = (d: string, c: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const fill = (d: string, c: string, more = '') => `<path d="${d}" fill="${c}" ${more}/>`

const ROLL = 'roll'
class Paper {
  defs = ''
  private n = 0
  /** A colour lit from the upper left. */
  lit(c: Hex, up = 0.16, down = 0.3): string {
    const id = `g${this.n++}`
    this.defs += `<linearGradient id="${id}" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${lighter(c, up)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${darker(c, down)}"/></linearGradient>`
    return `url(#${id})`
  }
  clip(inner: string): string {
    const id = `c${this.n++}`
    this.defs += `<clipPath id="${id}">${inner}</clipPath>`
    return `clip-path="url(#${id})"`
  }
  /** A shape with volume: lit, with a soft shadow on its right inside its own outline. */
  form(d: string, c: Hex, shade = ROLL, up?: number, down?: number): string {
    // The usual shadow rolls in softly. Parts that bring a shape of their own keep it.
    const soft = shade === ROLL
    return `${fill(d, this.lit(c, up, down))}<g ${this.clip(`<path d="${d}"/>`)}>${soft ? '<rect x="-20" y="-20" width="260" height="260" fill="url(#roll)"/>' : fill(shade, darker(c, 0.5), 'opacity=".12"')}</g>`
  }
}

const headPath = ({ cheek, jaw, chin, end }: Face) =>
  `M100 36 C${100 - cheek * 0.72} 36 ${100 - cheek} 58 ${100 - cheek} 86 C${100 - cheek} 106 ${100 - jaw - 2} 116 ${100 - jaw} 122 C${100 - jaw * 0.82} ${end - 6} ${100 - chin - 4} ${end} 100 ${end} C${100 + chin + 4} ${end} ${100 + jaw * 0.82} ${end - 6} ${100 + jaw} 122 C${100 + jaw + 2} 116 ${100 + cheek} 106 ${100 + cheek} 86 C${100 + cheek} 58 ${100 + cheek * 0.72} 36 100 36 Z`

/* ---------- Hair ---------- */

/** `back` lies behind the head, `front` over it, `lines` are strands that catch the light. */
function hairOf(kind: AvatarSpec['hair'], p: Paper, c: Hex, f: Face): { back: string; front: string } {
  const w = f.cheek
  const [L, R] = [100 - w, 100 + w]
  const light = lighter(c, 0.28)
  const form = (d: string) => p.form(d, c, undefined, 0.2, 0.35)
  const strands = (...ds: string[]) => ds.map((d) => stroke(d, light, 1.6, 'opacity=".5"')).join('')
  const dark = (...ds: string[]) => ds.map((d) => stroke(d, darker(c, 0.4), 1.4, 'opacity=".5"')).join('')
  const slick = form(`M${L - 2} 92 C${L - 7} 54 ${L + 12} 26 101 26 C${R - 12} 26 ${R + 7} 54 ${R + 2} 92 C${R - 1} 72 ${R - 8} 58 ${R - 19} 51 C110 45 90 45 ${L + 19} 51 C${L + 8} 58 ${L + 1} 72 ${L - 2} 92 Z`) +
    strands('M74 50 C80 38 92 31 106 30', 'M84 47 C92 38 104 34 118 36', 'M96 45 C104 40 116 40 128 46') + dark('M68 58 C72 44 82 34 94 30', 'M104 45 C114 42 124 46 132 54')
  const crownLock = `M${L - 2} 94 C${L - 8} 56 ${L + 8} 24 104 23 C${R - 2} 23 ${R + 8} 56 ${R + 2} 94 C${R} 78 ${R - 3} 68 ${R - 7} 61`
  switch (kind) {
    case 'bald':
      return { back: '', front: `<ellipse cx="84" cy="50" rx="13" ry="6" fill="#fff" opacity=".22" transform="rotate(-24 84 50)"/>` }
    case 'buzz':
      return { back: '', front: `<g opacity=".82">${form(`M${L + 0.5} 86 C${L - 3} 54 ${L + 13} 32 100 32 C${R - 13} 32 ${R + 3} 54 ${R - 0.5} 86 C${R - 3} 70 ${R - 7} 61 ${R - 16} 57 C110 53 90 53 ${L + 16} 57 C${L + 7} 61 ${L + 3} 70 ${L + 0.5} 86 Z`)}</g>` }
    case 'short':
      return { back: '', front: form(`${crownLock} C118 66 98 62 80 52 C74 62 ${L + 1} 74 ${L - 2} 94 Z`) + strands('M80 50 C88 38 100 32 114 32', 'M92 56 C102 46 114 42 126 46') + dark('M86 54 C94 42 108 36 122 38', 'M106 62 C114 54 124 52 134 58') }
    case 'parted':
      return { back: '', front: form(`${crownLock} C116 62 90 58 80 42 C78 58 ${L + 2} 70 ${L - 2} 94 Z`) + strands('M82 42 C94 34 112 32 126 42', 'M84 47 C98 44 116 44 131 54', 'M74 46 C68 54 65 62 63 72') + dark('M81 42 C84 34 92 28 100 26', 'M90 54 C104 52 120 54 134 62') }
    case 'quiff':
      return { back: '', front: form(`M${L - 2} 92 C${L - 8} 64 ${L - 2} 46 72 38 C70 18 98 8 124 14 C146 18 150 36 ${R - 1} 48 C${R + 6} 62 ${R + 5} 78 ${R + 2} 92 C${R} 76 ${R - 4} 66 ${R - 10} 58 C112 62 90 58 80 50 C70 62 ${L + 1} 74 ${L - 2} 92 Z`) + strands('M78 44 C80 28 98 18 118 20', 'M86 48 C92 34 108 26 130 28', 'M98 52 C106 42 120 36 136 40') + dark('M82 46 C86 32 100 22 122 24', 'M92 50 C100 38 116 32 134 34') }
    case 'slick':
      return { back: '', front: slick }
    case 'messy':
      return { back: '', front: form(`M${L - 3} 96 L${L - 10} 78 L${L - 4} 74 L${L - 12} 56 L${L} 54 L${L - 2} 34 L${L + 14} 38 L78 18 L92 28 L108 12 L116 27 L134 20 L133 36 L${R + 8} 38 L${R + 3} 54 L${R + 12} 60 L${R + 4} 74 L${R + 9} 82 L${R + 2} 96 C${R} 80 ${R - 2} 74 ${R - 8} 66 L122 72 L118 60 L104 73 L98 59 L84 72 L80 58 C70 66 ${L + 1} 78 ${L - 3} 96 Z`) + strands('M74 40 L82 28', 'M96 50 L104 26', 'M118 50 L126 32', 'M66 62 L64 48') + dark('M86 54 L92 34', 'M108 56 L114 34', 'M130 56 L138 44') }
    case 'curly': {
      const spots = [[62, 78, 11], [57, 62, 12], [64, 46, 14], [78, 33, 14], [96, 27, 15], [115, 29, 14], [131, 40, 14], [142, 57, 12], [139, 76, 11], [82, 49, 12], [100, 46, 13], [118, 48, 12]]
      return { back: '', front: spots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.lit(c, 0.18, 0.35)}"/>`).join('') + spots.map(([x, y, r]) => stroke(`M${x - r * 0.5} ${y + r * 0.1} A${r * 0.55} ${r * 0.55} 0 1 1 ${x + r * 0.45} ${y + r * 0.3}`, light, 1.5, 'opacity=".45"')).join('') }
    }
    case 'afro':
      return { back: `<circle cx="100" cy="66" r="63" fill="${p.lit(c, 0.16, 0.4)}"/>` + Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return `<circle cx="${(100 + Math.cos(a) * 58).toFixed(1)}" cy="${(66 + Math.sin(a) * 58).toFixed(1)}" r="9" fill="${i > 1 && i < 9 ? darker(c, 0.3) : c}"/>` }).join(''), front: form(`M${L - 3} 90 C${L - 8} 46 ${L + 16} 28 100 28 C${R - 16} 28 ${R + 8} 46 ${R + 3} 90 C${R - 1} 74 ${R - 5} 62 ${R - 14} 57 C112 51 88 51 ${L + 14} 57 C${L + 5} 62 ${L + 1} 74 ${L - 3} 90 Z`) + strands('M66 40 C74 26 88 18 104 18', 'M60 56 C62 48 64 44 68 40') }
    case 'thinning':
      return { back: '', front: both((x) => form(`M${x(L - 3)} 102 C${x(L - 11)} 80 ${x(L - 6)} 58 ${x(L + 7)} 50 C${x(L + 5)} 62 ${x(L + 7)} 72 ${x(L + 4)} 82 C${x(L + 2)} 90 ${x(L)} 96 ${x(L - 3)} 102 Z`)) + `<g opacity=".5">${stroke('M76 46 C88 34 108 32 122 42', c, 3)}${stroke('M80 42 C90 33 104 30 116 36', c, 2)}</g><ellipse cx="86" cy="50" rx="11" ry="5" fill="#fff" opacity=".18" transform="rotate(-20 86 50)"/>` }
    case 'tonsure':
      return { back: '', front: form(`M${L - 3} 100 C${L - 9} 70 ${L} 50 ${L + 12} 46 C${L + 24} 58 ${R - 24} 58 ${R - 12} 46 C${R} 50 ${R + 9} 70 ${R + 3} 100 C${R + 1} 84 ${R - 2} 72 ${R - 8} 66 C120 72 80 72 ${L + 8} 66 C${L + 2} 72 ${L - 1} 84 ${L - 3} 100 Z`) + strands('M74 58 V66', 'M88 60 V68', 'M102 61 V69', 'M116 60 V68') + `<ellipse cx="86" cy="46" rx="11" ry="5" fill="#fff" opacity=".2" transform="rotate(-18 86 46)"/>` }
    case 'bob':
      return { back: form(`M${L - 8} 84 C${L - 14} 40 ${L + 8} 20 100 20 C${R - 8} 20 ${R + 14} 40 ${R + 8} 84 C${R + 12} 108 ${R + 10} 126 ${R + 8} 136 C${R - 2} 146 ${R - 16} 142 ${R - 18} 134 L${L + 18} 134 C${L + 16} 142 ${L + 2} 146 ${L - 8} 136 C${L - 10} 126 ${L - 12} 108 ${L - 8} 84 Z`), front: form(`M${L - 5} 118 C${L - 13} 58 ${L + 8} 24 104 23 C${R - 2} 23 ${R + 12} 56 ${R + 5} 118 C${R + 2} 96 ${R} 80 ${R - 5} 68 C116 66 92 58 82 44 C78 62 ${L + 1} 78 ${L - 5} 118 Z`) + strands('M83 44 C96 34 114 34 128 46', 'M86 50 C100 48 118 50 132 62', `M75 48 C68 62 64 80 ${L} 100`) }
    case 'fringe':
      return { back: form(`M${L - 8} 90 C${L - 12} 44 ${L + 8} 20 100 20 C${R - 8} 20 ${R + 12} 44 ${R + 8} 90 L${R + 10} 128 C${R} 136 ${R - 12} 132 ${R - 14} 126 L${L + 14} 126 C${L + 12} 132 ${L} 136 ${L - 10} 128 Z`), front: form(`M${L - 5} 112 C${L - 13} 58 ${L + 8} 23 100 23 C${R - 8} 23 ${R + 13} 58 ${R + 5} 112 C${R + 2} 96 ${R - 1} 84 ${R - 5} 74 Q116 79 100 78 T${L + 5} 74 C${L + 1} 84 ${L - 2} 96 ${L - 5} 112 Z`) + strands('M72 72 C72 54 82 36 98 28', 'M88 76 C88 58 94 42 104 30', 'M106 77 C108 60 108 46 106 32') + dark('M80 75 C80 58 88 42 100 30', 'M118 76 C120 60 116 44 108 32') }
    case 'long':
      return { back: form(`M${L - 7} 84 C${L - 14} 38 ${L + 8} 18 100 18 C${R - 8} 18 ${R + 14} 38 ${R + 7} 84 C${R + 10} 124 ${R + 16} 150 ${R + 14} 190 H${L - 14} C${L - 16} 150 ${L - 10} 124 ${L - 7} 84 Z`), front: form(`M${L - 6} 150 C${L - 14} 100 ${L - 12} 22 100 22 C${R + 12} 22 ${R + 14} 100 ${R + 6} 150 C${R + 1} 118 ${R + 2} 74 101 42 C${L - 2} 74 ${L - 1} 118 ${L - 6} 150 Z`) + strands(`M99 42 C74 54 ${L} 84 ${L - 4} 126`, `M103 42 C126 54 ${R} 80 ${R + 3} 116`, `M98 32 C76 38 62 62 ${L - 4} 92`) }
    case 'wavy':
      return { back: form(`M${L - 8} 80 C${L - 16} 38 ${L + 8} 17 100 17 C${R - 8} 17 ${R + 16} 38 ${R + 8} 80 C${R + 20} 92 ${R + 6} 104 ${R + 14} 118 C${R + 24} 132 ${R + 8} 142 ${R + 14} 158 C${R + 12} 172 ${R - 6} 168 ${R - 14} 158 H${L + 14} C${L + 6} 168 ${L - 12} 172 ${L - 14} 158 C${L - 8} 142 ${L - 24} 132 ${L - 14} 118 C${L - 6} 104 ${L - 20} 92 ${L - 8} 80 Z`), front: form(`M${L - 6} 122 C${L - 16} 104 ${L - 2} 92 ${L - 6} 74 C${L - 4} 40 ${L + 14} 20 106 20 C${R + 2} 20 ${R + 12} 56 ${R + 6} 78 C${R + 12} 94 ${R + 2} 106 ${R + 8} 122 C${R - 4} 112 ${R + 2} 86 ${R - 8} 68 C122 60 100 62 86 40 C82 60 ${L + 6} 68 ${L + 2} 84 C${L - 2} 98 ${L + 4} 110 ${L - 6} 122 Z`) + strands('M88 40 C100 32 118 32 130 46', 'M92 50 C106 50 122 52 134 66', `M80 44 C68 56 60 68 ${L - 2} 88`) }
    case 'bun':
      return { back: `<circle cx="100" cy="21" r="19" fill="${p.lit(c, 0.2, 0.35)}"/>${stroke('M87 18 C92 8 108 7 113 17', light, 1.8, 'opacity=".5"')}${stroke('M88 26 C96 18 106 18 112 25', darker(c, 0.4), 1.6, 'opacity=".5"')}`, front: slick }
    case 'tail':
      return { back: form(`M${R - 16} 32 C${R + 22} 22 ${R + 36} 62 ${R + 26} 104 C${R + 22} 124 ${R + 26} 138 ${R + 30} 150 C${R + 12} 146 ${R + 6} 128 ${R + 8} 106 C${R + 10} 80 ${R + 6} 58 ${R - 14} 50 Z`), front: slick }
    case 'braids':
      return {
        back: '',
        front: both((x) => [122, 135, 148, 161, 173].map((y, i) => `<ellipse cx="${x(L - 5 + (i % 2) * 2)}" cy="${y}" rx="${10 - i * 0.7}" ry="9" fill="${p.lit(c, 0.2, 0.35)}"/>${stroke(`M${x(L - 11)} ${y - 1} Q${x(L - 5)} ${y + 5} ${x(L + 1)} ${y - 1}`, darker(c, 0.4), 1.3, 'opacity=".5"')}`).join('') + `<rect x="${x(L - 5) - 6}" y="178" width="12" height="5" rx="2.5" fill="#d8453c"/>`) +
          form(`M${L - 4} 122 C${L - 14} 70 ${L - 8} 22 100 22 C${R + 8} 22 ${R + 14} 70 ${R + 4} 122 C${R + 2} 100 ${R + 2} 70 100 40 C${L - 2} 70 ${L - 2} 100 ${L - 4} 122 Z`) + strands(`M98 40 C78 48 64 66 ${L} 92`, `M102 40 C122 48 136 66 ${R} 92`, 'M96 30 C78 34 66 50 62 66'),
      }
    case 'puffs':
      return { back: both((x) => `<circle cx="${x(58)}" cy="31" r="20" fill="${p.lit(c, 0.2, 0.35)}"/>${stroke(`M${x(47)} 28 C${x(50)} 18 ${x(62)} 16 ${x(68)} 24`, light, 1.8, 'opacity=".45"')}`), front: form(`M${L - 2} 92 C${L - 7} 52 ${L + 12} 26 100 26 C${R - 12} 26 ${R + 7} 52 ${R + 2} 92 C${R - 1} 74 ${R - 6} 62 ${R - 14} 56 C114 54 106 50 100 42 C94 50 86 54 ${L + 14} 56 C${L + 6} 62 ${L + 1} 74 ${L - 2} 92 Z`) + strands('M98 42 C88 46 76 50 70 56', 'M96 32 C84 34 74 42 68 50') }
    case 'wild':
      return { back: form(`M${L - 6} 110 C${L - 30} 108 ${L - 18} 92 ${L - 26} 82 C${L - 34} 66 ${L - 16} 62 ${L - 20} 48 C${L - 18} 30 ${L + 2} 38 ${L + 4} 22 C74 6 88 20 100 10 C114 0 122 18 134 14 C148 14 142 32 ${R + 12} 32 C${R + 28} 40 ${R + 14} 56 ${R + 24} 66 C${R + 34} 80 ${R + 14} 88 ${R + 18} 100 C${R + 14} 112 ${R + 8} 110 ${R + 6} 110 Z`), front: form(`M${L - 3} 96 C${L - 12} 74 ${L - 8} 50 72 40 C84 30 118 30 130 40 C${R + 8} 50 ${R + 12} 74 ${R + 3} 96 C${R} 78 ${R - 4} 66 ${R - 14} 58 C118 50 110 58 100 50 C90 58 82 50 ${L + 14} 58 C${L + 4} 66 ${L} 78 ${L - 3} 96 Z`) + strands('M54 62 C46 56 48 46 56 42', 'M74 28 C80 20 88 22 94 18', 'M118 20 C126 18 130 24 134 24', 'M146 48 C152 52 150 60 154 66', 'M50 88 C44 82 46 78 44 72') }
  }
}

/* ---------- Clothes ---------- */

const SHOULDERS = 'M12 204 C14 180 38 168 76 158 C84 166 92 170 100 170 C108 170 116 166 124 158 C162 168 186 180 188 204 Z'

function outfitOf(kind: AvatarSpec['outfit'], p: Paper, c: Hex): string {
  const base = (col = c) => p.form(SHOULDERS, col, 'M130 140 H240 V240 H140 C150 200 150 180 130 140 Z')
  const [lo, hi] = [darker(c, 0.35), lighter(c, 0.22)]
  const folds = stroke('M40 204 C42 192 46 186 52 182', lo, 1.8, 'opacity=".5"') + stroke('M160 204 C158 192 154 186 148 182', lo, 1.8, 'opacity=".5"')
  const seam = (d: string, col = lo, w = 1.8) => stroke(d, col, w, 'opacity=".7"')
  const shirt = (col: Hex) => fill('M74 158 L100 204 L126 158 L112 150 H88 Z', col) + both((x) => p.form(`M${x(80)} 150 L${x(70)} 160 L${x(88)} 182 L${x(100)} 170 Z`, col, 'M0 0', 0.1, 0.14))
  const lapels = (col: Hex) => both((x) => p.form(`M${x(72)} 158 L${x(54)} 174 L${x(66)} 180 L${x(60)} 187 L${x(95)} 206 L${x(100)} 204 Z`, col, 'M0 0', 0.14, 0.22) + stroke(`M${x(54)} 174 L${x(66)} 180 L${x(60)} 187`, darker(col, 0.4), 1.3, 'opacity=".7"'))
  const tie = (col: Hex) => p.form('M94 170 H106 L108 178 L104 181 L109 206 H91 L96 181 L92 178 Z', col)
  switch (kind) {
    case 'tee':
      return base() + stroke('M75 159 C82 174 118 174 125 159', lo, 4.5, 'opacity=".55"') + folds
    case 'shirt':
      return base() + both((x) => p.form(`M${x(78)} 151 L${x(66)} 163 L${x(86)} 184 L${x(100)} 171 Z`, lighter(c, 0.08), 'M0 0')) + seam('M100 172 V204') + `<circle cx="104" cy="186" r="2" fill="${hi}"/><circle cx="104" cy="198" r="2" fill="${hi}"/>` + folds
    case 'jumper':
      return base() + stroke('M74 157 C80 177 120 177 126 157', hi, 7) + stroke('M74 157 C80 177 120 177 126 157', lo, 7, 'stroke-dasharray="1.500 3.500" opacity=".5"') + [0, 1, 2, 3, 4, 5, 6].map((i) => seam(`M${46 + i * 18} 188 l5 6 l5 -6`, hi, 2)).join('') + folds
    case 'polo':
      return base() + p.form('M76 144 C84 152 116 152 124 144 L127 164 C116 174 84 174 73 164 Z', c, undefined, 0.18, 0.25) + seam('M75 157 C86 166 114 166 125 157') + folds
    case 'hoodie':
      return p.form('M58 166 C56 146 74 138 84 146 C90 156 110 156 116 146 C126 138 144 146 142 166 C130 182 112 184 100 184 C88 184 70 182 58 166 Z', darker(c, 0.12)) + base() + p.form('M62 162 C68 152 76 154 80 156 C86 172 114 172 120 156 C124 154 132 152 138 162 C130 184 112 190 100 190 C88 190 70 184 62 162 Z', lighter(c, 0.05)) + stroke('M88 184 C87 192 88 198 86 204', '#f4efe6', 2.6) + stroke('M112 184 C113 192 112 198 114 204', '#f4efe6', 2.6)
    case 'overalls':
      return p.form(SHOULDERS, '#e9e1d2') + stroke('M75 159 C82 173 118 173 125 159', '#b9ad97', 3.5, 'opacity=".7"') + both((x) => p.form(`M${x(58)} 163 L${x(72)} 159 L${x(80)} 190 L${x(66)} 192 Z`, c)) + p.form('M62 188 H138 V206 H62 Z', c) + both((x) => `<circle cx="${x(73)}" cy="190" r="4" fill="#e2b84c" stroke="#8d6a17" stroke-width="1"/>`) + seam('M66 193 H134', hi, 1.4)
    case 'suit':
      return base() + shirt('#f3f1ec') + tie(c === '#b03a35' ? '#1f2937' : '#b03a35') + lapels(c) + folds
    case 'waistcoat':
      return p.form(SHOULDERS, '#efeae0') + shirt('#f7f4ee') + p.form('M68 160 L52 206 H148 L132 160 L100 196 Z', c) + `<circle cx="100" cy="202" r="2" fill="#e2b84c"/>` + stroke('M112 203 C122 196 130 198 136 204', '#e2b84c', 1.8)
    case 'coat':
      return base() + p.form('M80 154 L100 186 L120 154 L112 148 H88 Z', '#e9e1d2', 'M0 0') + both((x) => p.form(`M${x(78)} 146 L${x(50)} 164 L${x(60)} 184 L${x(98)} 206 L${x(100)} 188 Z`, lighter(c, 0.06), 'M0 0') + stroke(`M${x(50)} 164 L${x(60)} 184 L${x(98)} 206`, lo, 1.5, 'opacity=".7"')) + folds
    case 'lab':
      return p.form(SHOULDERS, '#eef1f2') + shirt(lighter(c, 0.15)) + lapels('#fbfcfc') + stroke('M136 192 h18', '#b8c1c5', 1.6) + `<rect x="141" y="184" width="3" height="10" rx="1" fill="#3b6ea5"/><rect x="147" y="185" width="3" height="9" rx="1" fill="#b03a35"/>`
    case 'scrubs':
      return base() + fill('M77 157 L100 190 L123 157 L112 150 H88 Z', darker(c, 0.2), 'opacity=".0"') + stroke('M75 158 L100 192 L125 158', hi, 5) + folds + stroke('M134 192 h18 v12', lo, 1.6, 'opacity=".6"')
    case 'habit':
      return base() + p.form('M58 166 C60 150 74 148 80 152 C88 166 112 166 120 152 C126 148 140 150 142 166 C134 188 114 196 100 196 C86 196 66 188 58 166 Z', darker(c, 0.1)) + seam('M66 172 C76 186 90 188 100 188') + stroke('M100 194 V206', '#d9cfbd', 4)
    case 'armour':
      return p.form(SHOULDERS, '#8d98a5', undefined, 0.35, 0.4) + p.form('M72 150 C84 160 116 160 128 150 L132 168 C118 180 82 180 68 168 Z', '#a9b4c0', undefined, 0.35, 0.35) + both((x) => p.form(`M${x(8)} 206 C${x(10)} 180 ${x(30)} 168 ${x(56)} 168 C${x(60)} 180 ${x(56)} 196 ${x(50)} 206 Z`, '#a3aebb', 'M0 0', 0.4, 0.4) + stroke(`M${x(18)} 196 C${x(26)} 182 ${x(40)} 176 ${x(56)} 176`, '#5f6b78', 1.6)) + p.form('M84 184 H116 L112 206 H88 Z', c)
    case 'uniform':
      return base() + p.form('M76 150 C84 158 116 158 124 150 L127 166 C114 174 86 174 73 166 Z', darker(c, 0.15)) + seam('M100 170 V204', hi) + [178, 190, 202].map((y) => `<circle cx="93" cy="${y}" r="2.600" fill="#e8c25a"/><circle cx="107" cy="${y}" r="2.600" fill="#e8c25a"/>`).join('') + both((x) => p.form(`M${x(20)} 184 L${x(54)} 166 L${x(60)} 174 L${x(28)} 192 Z`, '#d9ad3c', 'M0 0'))
    case 'gown':
      return `<g>${p.form('M34 206 C44 186 62 178 74 184 C84 190 92 194 100 194 C108 194 116 190 126 184 C138 178 156 186 166 206 Z', c)}</g>` + stroke('M40 204 C50 188 64 182 74 187 C84 193 92 197 100 197 C108 197 116 193 126 187 C136 182 150 188 160 204', hi, 2.2, 'opacity=".8"')
    case 'royal':
      return base() + p.form('M48 170 C60 152 74 150 80 152 C88 170 112 170 120 152 C126 150 140 152 152 170 C140 196 116 206 100 206 C84 206 60 196 48 170 Z', '#f6f1e6', undefined, 0.1, 0.14) + [[62, 172], [74, 184], [88, 193], [112, 193], [126, 184], [138, 172], [76, 168], [124, 168]].map(([x, y]) => fill(`M${x} ${y - 4} l2.500 6 h-5 Z`, '#2a2326')).join('') + `<circle cx="100" cy="186" r="6" fill="${p.lit('#e2b84c', 0.3)}"/><circle cx="100" cy="186" r="3" fill="#b03a35"/>`
    case 'track':
      return base() + p.form('M76 148 C84 158 116 158 124 148 L128 166 L100 180 L72 166 Z', c) + stroke('M100 164 V204', hi, 2.2) + both((x) => stroke(`M${x(58)} 166 C${x(40)} 176 ${x(32)} 188 ${x(30)} 204`, '#f4efe6', 3.4) + stroke(`M${x(50)} 168 C${x(33)} 177 ${x(25)} 188 ${x(22)} 202`, '#f4efe6', 3.4))
  }
}

/* ---------- Hats ---------- */

/** Which hats hide the hair above their brim, and which hide all of it. */
const LOOSE: AvatarSpec['hat'][] = ['none', 'crown', 'tiara', 'nurse']
const COVERS: AvatarSpec['hat'][] = ['hood', 'helmet', 'nemes', 'scarf']

function hatOf(kind: AvatarSpec['hat'], p: Paper, c: Hex, f: Face): { back: string; front: string } {
  const [L, R] = [100 - f.cheek, 100 + f.cheek]
  /** What the brim throws on the forehead. */
  const cast = `<ellipse cx="102" cy="62" rx="${f.cheek - 3}" ry="8" fill="#200c06" opacity=".22"/>`
  const only = (front: string, back = '') => ({ back, front })
  const band = (d: string, col: string, w: number) => stroke(d, col, w)
  switch (kind) {
    case 'none':
      return only('')
    case 'cap':
      return only(cast + p.form(`M${L - 5} 62 C${L - 9} 28 78 13 100 13 C122 13 ${R + 9} 28 ${R + 5} 62 C124 53 76 53 ${L - 5} 62 Z`, c) + stroke('M100 13 C90 24 86 40 86 55 M100 13 C112 24 116 40 116 55', darker(c, 0.35), 1.5, 'opacity=".6"') + `<circle cx="100" cy="13" r="3.500" fill="${lighter(c, 0.2)}"/>` + p.form('M58 60 C74 48 128 48 144 60 C150 70 142 74 132 70 C114 63 88 63 70 70 C58 74 52 68 58 60 Z', darker(c, 0.18)) + `<path d="M100 27 C103 32 108 36 108 40.500 A8 7.500 0 0 1 92 40.500 C92 36 97 32 100 27 Z" fill="#ffd36b"/>`)
    case 'flat':
      return only(cast + p.form(`M${L - 8} 62 C${L - 16} 38 66 22 104 20 C142 18 ${R + 16} 42 ${R + 6} 62 C126 50 80 50 ${L - 8} 62 Z`, c) + stroke('M62 48 C84 36 122 34 144 48', darker(c, 0.35), 1.6, 'opacity=".5"') + stroke('M82 24 L78 52 M104 20 V49 M126 24 L128 52', lighter(c, 0.2), 1.2, 'opacity=".4"') + p.form('M56 60 C76 49 126 49 144 60 C140 69 122 66 100 66 C78 66 60 69 56 60 Z', darker(c, 0.2)))
    case 'beanie':
      return only(cast + `<circle cx="100" cy="11" r="11" fill="${p.lit('#f4efe6', 0, 0.2)}"/>` + p.form(`M${L - 4} 56 C${L - 6} 26 78 16 100 16 C122 16 ${R + 6} 26 ${R + 4} 56 Z`, c) + [72, 86, 100, 114, 128].map((x) => stroke(`M${x} 50 C${(x + 100) / 2 - (100 - x) * 0.25} 34 ${(x + 100) / 2} 24 100 17`, darker(c, 0.35), 1.4, 'opacity=".45"')).join('') + p.form(`M${L - 8} 50 Q100 40 ${R + 8} 50 L${R + 6} 67 Q100 57 ${L - 6} 67 Z`, lighter(c, 0.14)) + [62, 72, 82, 92, 102, 112, 122, 132, 140].map((x) => stroke(`M${x} 48 V62`, darker(c, 0.3), 1.5, 'opacity=".4"')).join(''))
    case 'beret':
      return only(cast + p.form(`M${L - 2} 60 C${L - 26} 50 ${L - 14} 20 84 16 C120 10 158 26 154 46 C152 58 ${R + 4} 60 ${R + 2} 60 C122 52 78 52 ${L - 2} 60 Z`, c) + stroke('M94 15 q0 -8 5 -8', darker(c, 0.3), 3.5) + stroke('M56 44 C70 30 96 24 120 26', lighter(c, 0.3), 2, 'opacity=".4"'))
    case 'bowler':
      return only(cast + p.form('M60 54 C56 16 78 8 100 8 C122 8 144 16 140 54 Z', c) + p.form('M60 42 H140 L141 54 H59 Z', darker(c, 0.45)) + p.form('M44 50 C60 58 140 58 156 50 C160 58 146 66 100 66 C54 66 40 58 44 50 Z', c) + stroke('M72 36 C72 22 80 15 92 14', '#fff', 3, 'opacity=".18"'))
    case 'top':
      return only(cast + p.form('M64 54 L60 -12 C80 -7 120 -7 140 -12 L136 54 Z', c) + p.form('M63 36 C80 42 120 42 137 36 L136 54 H64 Z', '#b03a35') + p.form('M42 50 C60 59 140 59 158 50 C160 60 146 67 100 67 C54 67 40 60 42 50 Z', c) + stroke('M74 32 L71 0', '#fff', 4, 'opacity=".15"'))
    case 'fedora':
      return only(cast + p.form('M62 52 C62 30 66 12 80 10 C90 9 94 16 102 16 C110 16 112 8 122 10 C136 13 138 32 138 52 Z', c) + p.form('M62 40 C80 46 120 46 138 40 V53 H62 Z', darker(c, 0.5)) + p.form('M34 56 C54 44 60 51 100 51 C140 51 146 44 166 56 C152 70 128 68 100 66 C72 68 48 70 34 56 Z', c) + stroke('M80 34 C80 24 82 18 88 16', '#fff', 2.5, 'opacity=".16"'))
    case 'cowboy':
      return only(cast + p.form('M64 54 C62 28 66 4 82 8 C92 11 96 18 100 18 C104 18 108 11 118 8 C134 4 138 28 136 54 Z', c) + p.form('M64 42 C82 49 118 49 136 42 V54 H64 Z', darker(c, 0.5)) + `<circle cx="100" cy="49" r="3.500" fill="#e8c25a"/>` + p.form('M18 40 C34 60 62 52 100 52 C138 52 166 60 182 40 C178 68 140 72 100 68 C60 72 22 68 18 40 Z', c))
    case 'straw':
      return only(cast + p.form('M64 54 C62 24 78 14 100 14 C122 14 138 24 136 54 Z', '#dcb869') + [22, 30, 38].map((y) => stroke(`M68 ${y + 4} C82 ${y} 118 ${y} 132 ${y + 4}`, '#a8823a', 1.2, 'opacity=".5"')).join('') + p.form('M64 42 C82 48 118 48 136 42 V54 H64 Z', c) + p.form('M26 58 C46 46 70 52 100 52 C130 52 154 46 174 58 C156 72 128 69 100 67 C72 69 44 72 26 58 Z', '#dcb869') + stroke('M36 60 C58 54 142 54 164 60', '#a8823a', 1.2, 'opacity=".5"'))
    case 'pirate':
      return only(cast + '<g transform="translate(0 6)">' + p.form('M28 58 C30 20 66 2 100 4 C134 2 170 20 172 58 C146 44 124 50 100 50 C76 50 54 44 28 58 Z', c) + stroke('M30 56 C54 43 76 49 100 49 C124 49 146 43 170 56', '#e2b84c', 3.4) + `<g fill="#f4efe6"><circle cx="100" cy="24" r="8"/><rect x="95.500" y="28" width="9" height="7" rx="2"/></g><circle cx="97" cy="24" r="2" fill="${c}"/><circle cx="103" cy="24" r="2" fill="${c}"/>` + stroke('M86 34 L114 42 M114 34 L86 42', '#f4efe6', 3.2) + '</g>')
    case 'crown':
      return only(p.form(`M62 50 L54 14 L76 32 L88 6 L100 28 L112 6 L124 32 L146 14 L138 50 C120 43 80 43 62 50 Z`, '#edb73a', undefined, 0.4, 0.35) + stroke('M63 45 C82 38 118 38 137 45', '#8d6212', 1.6, 'opacity=".6"') + [[54, 14], [88, 6], [112, 6], [146, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.500" fill="${p.lit('#f6d06a', 0.4)}"/>`).join('') + `<circle cx="100" cy="36" r="4.600" fill="${p.lit('#c22f3a', 0.4)}"/><circle cx="80" cy="38" r="3.200" fill="${p.lit('#2f7fb0', 0.4)}"/><circle cx="120" cy="38" r="3.200" fill="${p.lit('#2f7fb0', 0.4)}"/>`)
    case 'tiara':
      return only(stroke('M64 50 C76 34 124 34 136 50', '#e9c15a', 4.5) + p.form('M72 43 L78 24 L88 35 L100 12 L112 35 L122 24 L128 43 C114 36 86 36 72 43 Z', '#efca6e', undefined, 0.4, 0.3) + `<circle cx="100" cy="29" r="4" fill="${p.lit('#7fd0e8', 0.5)}"/><circle cx="100" cy="12" r="3" fill="#fff"/><circle cx="78" cy="24" r="2.400" fill="#fff"/><circle cx="122" cy="24" r="2.400" fill="#fff"/>`)
    case 'chef':
      return only(cast + p.form('M64 50 L62 34 C38 34 38 4 64 6 C72 -10 94 -10 100 0 C108 -10 130 -10 138 6 C162 4 162 34 138 34 L136 50 Z', '#f7f5f0', undefined, 0, 0.16) + stroke('M80 34 C80 26 78 20 76 16 M100 36 V18 M120 34 C120 26 122 20 124 16', '#c4bdb0', 1.8, 'opacity=".7"') + p.form('M62 40 H138 V62 C120 56 80 56 62 62 Z', '#ffffff', undefined, 0, 0.12))
    case 'nurse':
      return only(p.form('M68 44 L62 16 C84 8 116 8 138 16 L132 44 C116 34 84 34 68 44 Z', '#fbfaf7', undefined, 0, 0.16) + `<path d="M97 15 h6 v5 h5 v6 h-5 v5 h-6 v-5 h-5 v-6 h5 Z" fill="#c9373c"/>` + stroke('M68 44 C84 34 116 34 132 44', '#c4bdb0', 1.6))
    case 'hard':
      return only(cast + p.form(`M${L - 4} 56 C${L - 6} 22 78 11 100 11 C122 11 ${R + 6} 22 ${R + 4} 56 Z`, '#f0b429', undefined, 0.3, 0.25) + p.form('M92 9 H108 L111 54 H89 Z', '#f6c34a', 'M0 0', 0.25) + p.form(`M${L - 12} 56 C76 48 124 48 ${R + 12} 56 C${R + 8} 66 120 62 100 62 C80 62 ${L - 8} 66 ${L - 12} 56 Z`, '#dd9f1b') + stroke('M72 44 C72 32 78 24 86 20', '#fff', 4, 'opacity=".4"'))
    case 'helmet':
      return only(p.form(`M100 10 C62 10 ${L - 9} 40 ${L - 8} 78 L${L - 4} 128 C${L + 2} 138 ${L + 10} 142 ${L + 14} 144 L${L + 5} 96 C${L + 3} 66 80 57 100 57 C120 57 ${R - 3} 66 ${R - 5} 96 L${R - 14} 144 C${R - 10} 142 ${R - 2} 138 ${R + 4} 128 L${R + 8} 78 C${R + 9} 40 138 10 100 10 Z`, '#9aa6b3', undefined, 0.45, 0.4) + stroke(`M${L + 14} 143 L${L + 5} 96 C${L + 3} 66 80 57 100 57 C120 57 ${R - 3} 66 ${R - 5} 96 L${R - 14} 143`, '#d9ad3c', 3) + p.form('M96 9 H104 V57 H96 Z', '#c3ccd5', 'M0 0') + p.form('M100 10 C96 -12 122 -20 146 -6 C160 4 162 24 156 40 C148 24 130 14 104 14 Z', c) + stroke('M108 6 C124 -4 142 2 152 22', lighter(c, 0.3), 2, 'opacity=".6"'))
    case 'officer':
      return only(cast + p.form('M46 34 C50 12 78 8 100 8 C122 8 150 12 154 34 C140 44 120 46 100 46 C80 46 60 44 46 34 Z', c) + p.form('M62 40 C80 46 120 46 138 40 L140 56 C120 50 80 50 60 56 Z', darker(c, 0.35)) + p.form('M58 56 C76 48 124 48 142 56 C140 72 118 68 100 68 C82 68 60 72 58 56 Z', '#17171a', undefined, 0.3) + `<path d="M100 20 l3.600 7.400 8 1.100 -5.800 5.600 1.400 8 -7.200 -3.800 -7.200 3.800 1.400 -8 -5.800 -5.600 8 -1.100 Z" fill="#e8c25a"/>` + stroke('M70 60 C84 54 116 54 130 60', '#fff', 1.6, 'opacity=".25"'))
    case 'hood':
      return { back: p.form('M100 4 C52 6 38 50 40 96 C40 130 46 160 42 186 H158 C154 160 160 130 160 96 C162 50 148 6 100 4 Z', darker(c, 0.35)), front: p.form(`M100 4 C50 6 36 50 38 96 C38 130 44 158 36 192 C58 188 70 170 74 156 C60 140 ${L - 1} 116 ${L - 1} 90 C${L} 54 76 38 100 38 C124 38 ${R} 54 ${R + 1} 90 C${R + 1} 116 140 140 126 156 C130 170 142 188 164 192 C156 158 162 130 162 96 C164 50 150 6 100 4 Z`, c) + stroke(`M74 156 C60 140 ${L - 1} 116 ${L - 1} 90 C${L} 54 76 38 100 38`, lighter(c, 0.25), 2, 'opacity=".5"') }
    case 'scarf':
      return { back: p.form('M100 14 C58 14 46 48 48 90 C48 124 56 150 66 164 H134 C144 150 152 124 152 90 C154 48 142 14 100 14 Z', darker(c, 0.25)), front: p.form(`M100 14 C56 14 44 50 47 92 C48 124 56 146 68 158 L100 166 L132 158 C144 146 152 124 153 92 C156 50 144 14 100 14 Z M100 46 C122 46 ${R - 1} 62 ${R - 1} 88 C${R - 1} 118 124 ${f.end + 1} 100 ${f.end + 1} C76 ${f.end + 1} ${L + 1} 118 ${L + 1} 88 C${L + 1} 62 78 46 100 46 Z`, c).replaceAll('<path d="M100 14', '<path fill-rule="evenodd" clip-rule="evenodd" d="M100 14') + stroke('M60 62 C64 40 80 27 98 25 M54 84 C54 70 56 60 60 54', lighter(c, 0.3), 2, 'opacity=".5"') }
    case 'nemes': {
      const gold = '#e2b13c'
      const blue = '#24558c'
      const side = both((x) => p.form(`M${x(66)} 40 C${x(42)} 60 ${x(34)} 100 ${x(26)} 146 L${x(34)} 196 L${x(66)} 198 L${x(68)} 140 C${x(58)} 118 ${x(58)} 90 ${x(66)} 60 Z`, gold, 'M0 0') + [70, 86, 102, 118, 134, 150, 166, 182].map((y, i) => stroke(`M${x(46 - i * 2)} ${y + 5} L${x(62)} ${y}`, blue, 5.5)).join(''))
      return { back: p.form('M100 8 C56 10 40 60 34 110 H166 C160 60 144 10 100 8 Z', blue), front: side + p.form(`M${L - 6} 66 C${L - 2} 30 76 12 100 12 C124 12 ${R + 2} 30 ${R + 6} 66 C120 54 80 54 ${L - 6} 66 Z`, gold) + [74, 87, 113, 126].map((x) => stroke(`M${x} ${56 - Math.abs(100 - x) * -0.1} C${x + (100 - x) * 0.2} 38 ${x + (100 - x) * 0.4} 26 ${x + (100 - x) * 0.6} 16`, blue, 5)).join('') + band(`M${L - 6} 66 C80 54 120 54 ${R + 6} 66`, '#f2cd68', 6) + p.form('M96 58 C90 44 92 32 100 30 C108 32 110 44 104 58 Z', '#f2cd68') + `<circle cx="100" cy="38" r="2.800" fill="#c22f3a"/>` }
    }
  }
}

/* ---------- The whole portrait ---------- */

const known = <T extends object>(set: T, key: PropertyKey): keyof T => (Object.hasOwn(set, key) ? (key as keyof T) : (Object.keys(set)[0] as keyof T))
const hex = (c: unknown, or: Hex): Hex => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : or)

/** The backdrop as it is painted: the chosen colour, calmed down the way a photographer's wall would be. */
export const studio = (c: unknown) => mix(hex(c, BACKDROPS[0]), '#34373b', 0.55)

/** `close` shows little more than the face, for places where the picture is small. */
export function avatarSvg(a: AvatarSpec, close = false): string {
  const p = new Paper()
  const f = FACES[known(FACES, a.face)]
  const eyes = EYES[known(EYES, a.eyes)]
  const nose = NOSES[known(NOSES, a.nose)]
  const age = known(AGES, a.age)
  const hat = known(HATS, a.hat)
  const extra = known(EXTRAS, a.extra)
  const beard = known(BEARDS, a.beard)
  const mouth = known(MOUTHS, a.mouth)
  const skin = hex(a.skin, SKINS[1])
  const locks = hex(a.hairColour, HAIR_COLOURS[1])
  const cloth = hex(a.colour, CLOTHES[0])
  const ground = studio(a.backdrop)
  // Shadows on skin are warmer, never grey.
  const shade = mix(darker(skin, 0.3), '#8a2f1c', 0.22)
  const deep = mix(darker(skin, 0.55), '#5a1a10', 0.25)
  const head = headPath(f)
  const [L, R] = [100 - f.cheek, 100 + f.cheek]
  const young = age === 'young'
  const Y = 90
  const brow = mix(locks, darker(skin, 0.6), a.hair === 'bald' ? 0.4 : 0.25)

  const hair = hairOf(known(HAIR, a.hair), p, locks, f)
  const top = hatOf(hat, p, cloth, f)
  const under = LOOSE.includes(hat) ? '' : p.clip('<rect x="-20" y="55" width="240" height="200"/>')
  const show = !COVERS.includes(hat)

  const eye = (x: number, i: number) => {
    const s = young ? 1.02 : 0.94
    const w = 10.5 * s
    const closed = !eyes.open || (a.eyes === 'wink' && i === 1)
    const lid = '#2a1712'
    if (closed) return stroke(`M${x - w} ${Y + 2} Q${x} ${Y - 7} ${x + w} ${Y + 2}`, lid, 2) + stroke(`M${x - w + 2} ${Y + 8} Q${x} ${Y + 5} ${x + w - 2} ${Y + 8}`, shade, 1.3, 'opacity=".6"')
    const o = eyes.open * s * 0.86
    const out = i ? 1 : -1
    const shape = `M${x - w} ${Y + (i ? 1 : -0.5)} C${x - w * 0.5} ${Y - o} ${x + w * 0.5} ${Y - o} ${x + w} ${Y + (i ? -0.5 : 1)} C${x + w * 0.5} ${Y + o * 0.72} ${x - w * 0.5} ${Y + o * 0.72} ${x - w} ${Y + (i ? 1 : -0.5)} Z`
    const ix = x + eyes.dx
    const iris = { '#1d1a1c': '#5b3a22', '#38261d': '#6b4526', '#5f3c25': '#6d5a2c', '#8f5c30': '#4d7a63', '#c08a45': '#3f7ba3', '#e2bd74': '#4a8bb5', '#b14a24': '#4f8a5a', '#a83e5b': '#6d5aa0' }[locks] ?? '#4f6f86'
    return (
      `<g ${p.clip(`<path d="${shape}"/>`)}>${fill(shape, '#efe9e2')}<circle cx="${ix}" cy="${Y - 0.5}" r="${6.2 * s}" fill="${darker(iris, 0.35)}"/><circle cx="${ix}" cy="${Y}" r="${5.2 * s}" fill="${iris}"/><path d="M${ix - 4} ${Y + 2} A4.500 4.500 0 0 0 ${ix + 4} ${Y + 2} Z" fill="${lighter(iris, 0.45)}" opacity=".7"/><circle cx="${ix}" cy="${Y - 0.5}" r="${2.8 * s}" fill="#120b0a"/><circle cx="${ix - 2}" cy="${Y - 2.8}" r="${1.05 * s}" fill="#fff" opacity=".9"/>${fill(`M${x - w} ${Y - o - 2} H${x + w} V${Y - o * 0.35} Q${x} ${Y - o * 0.95} ${x - w} ${Y - o * 0.2} Z`, '#3a1a12', 'opacity=".22"')}</g>` +
      stroke(`M${x - w} ${Y + (i ? 1 : -0.5)} C${x - w * 0.5} ${Y - o} ${x + w * 0.5} ${Y - o} ${x + w} ${Y + (i ? -0.5 : 1)}`, lid, a.eyes === 'lashes' ? 2.5 : 1.8) +
      stroke(`M${x - w * 0.8} ${Y - o * 0.8 - 2.5} Q${x} ${Y - o - 4} ${x + w * 0.8} ${Y - o * 0.8 - 2.5}`, shade, 1.4, 'opacity=".7"') +
      stroke(`M${x - w * 0.7} ${Y + o * 0.6 + 1} Q${x} ${Y + o * 0.72 + 1.6} ${x + w * 0.7} ${Y + o * 0.6 + 1}`, shade, 1.1, 'opacity=".6"') +
      (a.eyes === 'lashes' ? stroke(`M${x + out * w} ${Y - 0.5} l${out * 4.5} -4.500 M${x + out * w * 0.75} ${Y - o * 0.55} l${out * 3.5} -4.500 M${x + out * w * 0.4} ${Y - o * 0.75} l${out * 2} -4.500`, lid, 1.9) : '')
    )
  }
  const eyebrow = (s: 1 | -1) => {
    const [inner, outer, arch] = eyes.brow
    const x = (n: number) => 100 + s * n
    const thick = a.eyes === 'lashes' || young ? 2.6 : age === 'older' ? 4.4 : 3.8
    return fill(`M${x(9)} ${inner - thick / 2} Q${x(20)} ${(inner + outer) / 2 - arch - thick} ${x(31)} ${outer} Q${x(20)} ${(inner + outer) / 2 - arch + thick * 0.35} ${x(9)} ${inner + thick / 2} Z`, brow)
  }

  const lip = mouth === 'red' ? '#b3202c' : mix(skin, '#a8423a', 0.42)
  const M = f.end - 19
  const smileLines = stroke(`M${74} ${M - 9} Q71 ${M - 2} 74 ${M + 4} M126 ${M - 9} Q129 ${M - 2} 126 ${M + 4}`, shade, 1.2, 'opacity=".3"')
  const teeth = (d: string) => `${fill(d, '#4a1a19')}<g ${p.clip(`<path d="${d}"/>`)}><rect x="70" y="${M - 8}" width="60" height="10.500" fill="#fdfaf5"/><ellipse cx="100" cy="${M + 14}" rx="13" ry="7" fill="#d4686a"/></g>${stroke(d, darker(lip, 0.2), 1.1)}`
  const under_ = stroke(`M93 ${M + 9} Q100 ${M + 11.5} 107 ${M + 9}`, shade, 1.8, 'opacity=".5"')
  const lips: Record<keyof typeof MOUTHS, string> = {
    smile: fill(`M84 ${M - 1} Q92 ${M - 3.5} 100 ${M - 1.5} Q108 ${M - 3.5} 116 ${M - 1} Q100 ${M + 11} 84 ${M - 1} Z`, lip) + stroke(`M82 ${M - 2} Q100 ${M + 6} 118 ${M - 2}`, deep, 1.5) + under_ + smileLines,
    grin: teeth(`M80 ${M - 4} Q100 ${M} 120 ${M - 4} Q116 ${M + 9} 100 ${M + 9} T80 ${M - 4} Z`) + smileLines,
    laugh: teeth(`M78 ${M - 6} Q100 ${M - 2} 122 ${M - 6} Q120 ${M + 14} 100 ${M + 14} T78 ${M - 6} Z`) + smileLines,
    serious: fill(`M86 ${M} Q94 ${M - 4} 100 ${M - 2} Q106 ${M - 4} 114 ${M} Q100 ${M + 7} 86 ${M} Z`, lip) + stroke(`M85 ${M} H115`, deep, 1.4) + under_,
    smirk: fill(`M86 ${M + 1} Q95 ${M - 3} 101 ${M - 2} Q109 ${M - 4} 117 ${M - 4} Q106 ${M + 8} 86 ${M + 1} Z`, lip) + stroke(`M85 ${M + 1} Q102 ${M + 5} 119 ${M - 5}`, deep, 1.5) + stroke(`M124 ${M - 10} Q127 ${M - 4} 122 ${M}`, shade, 1.6, 'opacity=".6"'),
    frown: fill(`M86 ${M + 4} Q94 ${M - 3} 100 ${M - 1} Q106 ${M - 3} 114 ${M + 4} Q100 ${M + 5} 86 ${M + 4} Z`, lip) + stroke(`M84 ${M + 5} Q100 ${M - 3} 116 ${M + 5}`, deep, 1.5) + under_,
    open: `<ellipse cx="100" cy="${M + 2}" rx="8" ry="9.500" fill="${lip}"/><ellipse cx="100" cy="${M + 2}" rx="5.200" ry="6.600" fill="#4d1515"/>`,
    red: fill(`M83 ${M} Q93 ${M - 7} 100 ${M - 3.5} Q107 ${M - 7} 117 ${M} Q100 ${M + 13} 83 ${M} Z`, lip) + stroke(`M83 ${M} Q100 ${M + 4} 117 ${M}`, darker(lip, 0.5), 1.8) + `<ellipse cx="96" cy="${M + 5}" rx="5" ry="1.600" fill="#fff" opacity=".35"/>`,
  }

  const ny = nose.y - (young ? 3 : 0)
  const nw = nose.w * (young ? 0.8 : 1)
  const noseArt =
    fill(`M103 ${Y - 6} C105 ${Y + 6} ${103 + nw * 0.6} ${ny - 6} ${100 + nw} ${ny} Q${102 + nw * 0.4} ${ny + 4} 100 ${ny + 3} C103 ${ny - 6} 102 ${Y + 6} 103 ${Y - 6} Z`, shade, 'opacity=".42"') +
    (a.nose === 'hooked' ? stroke(`M95 ${Y - 1} Q91 ${Y + 8} 94 ${Y + 14}`, shade, 1.5, 'opacity=".55"') : '') +
    stroke(`M${100 - nw} ${ny - 1} Q${100 - nw + 1} ${ny + 3.5} ${100 - nw * 0.45} ${ny + 2} Q100 ${ny + 5.5} ${100 + nw * 0.45} ${ny + 2} Q${100 + nw - 1} ${ny + 3.5} ${100 + nw} ${ny - 1}`, deep, 1.3, 'opacity=".6"') +
    `<ellipse cx="98" cy="${ny - 4}" rx="2.600" ry="3.600" fill="#fff" opacity=".28"/>`

  const wrinkles =
    age === 'older'
      ? stroke('M80 62 Q100 58 120 62 M84 55.500 Q100 52.500 116 55.500', shade, 1.4, 'opacity=".5"') +
        both((x) => stroke(`M${x(76)} ${Y + 12} Q${x(82)} ${Y + 15} ${x(90)} ${Y + 12}`, shade, 1.4, 'opacity=".6"') + stroke(`M${x(L + 7)} ${Y - 1} l${x(0) ? 6 : -6} -3 M${x(L + 7)} ${Y + 4} l${x(0) ? 6 : -6} 2`, shade, 1.2, 'opacity=".5"') + stroke(`M${x(88)} ${ny} Q${x(76)} ${ny + 6} ${x(75)} ${M + 2}`, shade, 1.7, 'opacity=".55"'))
      : ''

  const beardForm = (d: string) => p.form(d, locks, undefined, 0.14, 0.35)
  const hairs = (...ds: string[]) => ds.map((d) => stroke(d, lighter(locks, 0.25), 1.3, 'opacity=".45"')).join('')
  const tash = beardForm(`M100 ${ny + 5} C92 ${ny + 2} 80 ${ny + 6} 72 ${M + 2} C82 ${M + 4} 94 ${M + 1} 100 ${M - 4} C106 ${M + 1} 118 ${M + 4} 128 ${M + 2} C120 ${ny + 6} 108 ${ny + 2} 100 ${ny + 5} Z`) + hairs(`M96 ${ny + 7} Q86 ${ny + 8} 79 ${M}`, `M104 ${ny + 7} Q114 ${ny + 8} 121 ${M}`)
  const E = f.end
  const gap = `M100 ${M - 6} C88 ${M - 7} 80 ${M - 4} 80 ${M} C82 ${M + 9} 92 ${M + 11} 100 ${M + 11} C108 ${M + 11} 118 ${M + 9} 120 ${M} C120 ${M - 4} 112 ${M - 7} 100 ${M - 6} Z`
  const hole = (outer: string) => beardForm(`${outer} ${gap}`).replaceAll('<path d="M', '<path fill-rule="evenodd" clip-rule="evenodd" d="M')
  const beards: Record<keyof typeof BEARDS, { under: string; over: string }> = {
    none: { under: '', over: '' },
    stubble: { under: `<g ${p.clip(`<path d="${head}"/>`)}>${fill(`M${L - 2} 98 C${L + 8} 112 78 ${ny + 5} 100 ${ny + 5} C122 ${ny + 5} ${R - 8} 112 ${R + 2} 98 V150 H${L - 2} Z`, locks, 'opacity=".26"')}</g>`, over: '' },
    moustache: { under: '', over: tash },
    handlebar: { under: '', over: beardForm(`M100 ${ny + 5} C90 ${ny + 1} 78 ${ny + 8} 68 ${M - 1} C60 ${M + 2} 57 ${M - 6} 61 ${M - 10} C54 ${M - 8} 52 ${M + 6} 62 ${M + 7} C78 ${M + 8} 94 ${M + 2} 100 ${M - 4} C106 ${M + 2} 122 ${M + 8} 138 ${M + 7} C148 ${M + 6} 146 ${M - 8} 139 ${M - 10} C143 ${M - 6} 140 ${M + 2} 132 ${M - 1} C122 ${ny + 8} 110 ${ny + 1} 100 ${ny + 5} Z`) + hairs(`M95 ${ny + 7} Q82 ${ny + 9} 70 ${M + 2}`, `M105 ${ny + 7} Q118 ${ny + 9} 130 ${M + 2}`) },
    goatee: { under: '', over: tash + beardForm(`M86 ${M + 9} C90 ${M + 13} 110 ${M + 13} 114 ${M + 9} C117 ${E - 2} 108 ${E + 13} 100 ${E + 14} C92 ${E + 13} 83 ${E - 2} 86 ${M + 9} Z`) + hairs(`M94 ${M + 14} Q95 ${E + 2} 99 ${E + 10}`, `M106 ${M + 14} Q105 ${E + 2} 101 ${E + 10}`) },
    full: { under: hole(`M${L - 2} 90 C${L + 4} 106 ${L + 8} 110 82 ${ny + 4} C92 ${ny} 108 ${ny} 118 ${ny + 4} C${R - 8} 110 ${R - 4} 106 ${R + 2} 90 C${R + 3} 122 ${R - 6} ${E + 2} 118 ${E + 9} C108 ${E + 14} 92 ${E + 14} 82 ${E + 9} C${L + 6} ${E + 2} ${L - 3} 122 ${L - 2} 90 Z`), over: tash + hairs(`M68 ${M - 4} Q70 ${M + 12} 80 ${E + 2}`, `M84 ${E - 6} Q88 ${E + 4} 94 ${E + 9}`, `M132 ${M - 4} Q130 ${M + 12} 120 ${E + 2}`, `M116 ${E - 6} Q112 ${E + 4} 106 ${E + 9}`) },
    long: { under: hole(`M${L - 2} 90 C${L + 4} 106 ${L + 8} 110 82 ${ny + 4} C92 ${ny} 108 ${ny} 118 ${ny + 4} C${R - 8} 110 ${R - 4} 106 ${R + 2} 90 C${R + 8} 124 ${R} 160 128 178 C118 192 108 198 100 200 C92 198 82 192 72 178 C${L} 160 ${L - 8} 124 ${L - 2} 90 Z`), over: tash + hairs(`M66 ${M - 4} Q66 146 80 178`, `M80 ${E - 6} Q82 164 92 190`, `M100 ${E - 2} V188`, `M134 ${M - 4} Q134 146 120 178`, `M120 ${E - 6} Q118 164 108 190`) },
  }

  const lens = (shape: string) => `<g fill="#dff1ff" fill-opacity=".16" stroke="#2b2320" stroke-width="2.800">${shape}</g>`
  const glint = both((x) => stroke(`M${x(82) - 7} ${Y + 3} L${x(82) - 1} ${Y - 7}`, '#fff', 2.4, 'opacity=".45"'))
  const extras: Record<keyof typeof EXTRAS, string> = {
    none: '',
    round: lens(both((x) => `<circle cx="${x(81)}" cy="${Y}" r="15.500"/>`)) + stroke(`M96 ${Y - 2} Q100 ${Y - 5} 104 ${Y - 2} M66 ${Y - 3} L${L} ${Y - 5} M134 ${Y - 3} L${R} ${Y - 5}`, '#2b2320', 2.6) + glint,
    square: lens(both((x) => `<rect x="${x(81) - 16}" y="${Y - 12}" width="32" height="24" rx="6"/>`)) + stroke(`M97 ${Y - 4} H103 M65 ${Y - 6} L${L} ${Y - 7} M135 ${Y - 6} L${R} ${Y - 7}`, '#2b2320', 3.2) + glint,
    half: `<g fill="#dff1ff" fill-opacity=".2" stroke="#c39a3c" stroke-width="2.200">${both((x) => `<path d="M${x(81) - 14} ${Y + 5} H${x(81) + 14} C${x(81) + 14} ${Y + 21} ${x(81) - 14} ${Y + 21} ${x(81) - 14} ${Y + 5} Z"/>`)}</g>` + stroke(`M95 ${Y + 7} Q100 ${Y + 3} 105 ${Y + 7} M67 ${Y + 6} L${L} ${Y - 3} M133 ${Y + 6} L${R} ${Y - 3}`, '#c39a3c', 2.2),
    monocle: `<circle cx="119" cy="${Y}" r="16" fill="#dff1ff" fill-opacity=".18" stroke="#d3a53a" stroke-width="3.200"/>` + stroke(`M134 ${Y + 6} C142 ${Y + 30} 136 ${Y + 50} 140 174`, '#d3a53a', 1.6) + stroke(`M112 ${Y + 4} L119 ${Y - 8}`, '#fff', 2.6, 'opacity=".5"'),
    patch: stroke(`M${L + 1} 72 L${R} 96`, '#1c1617', 3) + p.form(`M104 ${Y - 12} C114 ${Y - 13} 126 ${Y - 10} 134 ${Y - 4} C133 ${Y + 10} 126 ${Y + 15} 118 ${Y + 14} C108 ${Y + 12} 103 ${Y + 2} 104 ${Y - 12} Z`, '#2a2224', 'M0 0', 0.25),
    freckles: [[74, 104], [80, 107], [70, 109], [86, 103], [77, 112], [126, 104], [120, 107], [130, 109], [114, 103], [123, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.500" fill="${shade}" opacity=".75"/>`).join(''),
    earrings: both((x) => `<circle cx="${x(L - 2)}" cy="109" r="4.500" fill="none" stroke="#e8c25a" stroke-width="2.600"/><circle cx="${x(L - 2)}" cy="117" r="3" fill="${p.lit('#f2d47c', 0.4)}"/>`),
    pearls: [[72, 162], [79, 169], [87, 174], [96, 177], [105, 177], [114, 174], [122, 169], [128, 162]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${p.lit('#f6efe4', 0.2, 0.25)}"/>`).join('') + both((x) => `<circle cx="${x(L - 1)}" cy="109" r="3.800" fill="#f6efe4"/>`),
    scarf: p.form('M64 154 C80 166 120 166 136 154 C142 164 142 172 138 178 C118 190 82 190 62 178 C58 172 58 164 64 154 Z', '#c2453b') + p.form('M112 180 L132 176 L138 206 H114 Z', '#a93a31') + stroke('M68 164 C84 176 116 176 132 164', '#fff', 3, 'opacity=".35"') + stroke('M118 192 L135 189', '#fff', 3, 'opacity=".35"'),
    bow: p.form('M100 172 L76 160 V186 Z', '#b03a35', 'M0 0') + p.form('M100 172 L124 160 V186 Z', '#b03a35', 'M0 0') + p.form('M94 166 H106 V179 H94 Z', '#8f2b28', 'M0 0'),
    whistle: stroke('M72 160 C80 186 92 192 98 194 M128 160 C120 182 110 190 104 194', '#d8453c', 2.6) + `<circle cx="102" cy="197" r="6.500" fill="${p.lit('#c9d0d8', 0.4)}"/><rect x="102" y="190.500" width="15" height="6" rx="2" fill="${p.lit('#c9d0d8', 0.4)}"/>`,
    stethoscope: stroke('M70 158 C70 184 82 194 88 206 M130 158 C130 180 128 184 128 190', '#2b3440', 4) + `<circle cx="128" cy="194" r="7" fill="${p.lit('#c9d0d8', 0.4)}" stroke="#2b3440" stroke-width="2"/>`,
    medal: stroke('M136 178 L142 192 L150 178', '#2f5fa5', 5) + `<circle cx="143" cy="194" r="7" fill="${p.lit('#edb73a', 0.4)}"/>`,
    goggles: stroke(`M${L - 3} 58 C80 48 120 48 ${R + 3} 58`, '#2b2320', 7) + both((x) => `<circle cx="${x(82)}" cy="54" r="13.500" fill="${p.lit('#7fb7c9', 0.5, 0.45)}" stroke="#c08a45" stroke-width="4"/>`) + stroke('M76 58 L82 47 M112 58 L118 47', '#fff', 2.6, 'opacity=".6"'),
  }
  const low = ['pearls', 'scarf', 'bow', 'whistle', 'stethoscope', 'medal'].includes(extra)

  const headFill = p.lit(skin, 0.14, 0.12)
  const inHead = p.clip(`<path d="${head}"/>`)
  p.defs += `<linearGradient id="roll" gradientUnits="userSpaceOnUse" x1="96" y1="60" x2="168" y2="92"><stop offset="0" stop-color="#120c0a" stop-opacity="0"/><stop offset="1" stop-color="#120c0a" stop-opacity=".38"/></linearGradient><radialGradient id="bg" cx=".36" cy=".26" r=".95"><stop offset="0" stop-color="${lighter(ground, 0.3)}"/><stop offset=".55" stop-color="${ground}"/><stop offset="1" stop-color="${darker(ground, 0.45)}"/></radialGradient><radialGradient id="rose"><stop offset="0" stop-color="${mix(skin, '#e0382c', 0.6)}" stop-opacity="${brightness(skin) > 0.3 ? 0.17 : 0.12}"/><stop offset="1" stop-color="${mix(skin, '#e0382c', 0.6)}" stop-opacity="0"/></radialGradient>`

  const art =
    `<rect x="-1" y="-1" width="202" height="202" fill="url(#bg)"/>` +
    top.back +
    (show ? `<g ${under}>${hair.back}</g>` : '') +
    // Neck, with the shadow of the chin on it.
    fill('M80 116 H120 V152 C122 162 134 166 142 170 L100 196 L58 170 C66 166 78 162 80 152 Z', p.lit(darker(skin, 0.06), 0.04, 0.25)) +
    fill(`M80 126 H120 V142 C116 158 88 160 80 146 Z`, shade, 'opacity=".55"') +
    outfitOf(known(OUTFITS, a.outfit), p, cloth) +
    (low ? extras[extra] : '') +
    both((x) => `<ellipse cx="${x(L)}" cy="97" rx="8.500" ry="13" fill="${p.lit(darker(skin, 0.05))}"/>${stroke(`M${x(L - 3)} 90 Q${x(L - 5)} 97 ${x(L)} 103`, shade, 2, 'opacity=".7"')}`) +
    fill(head, headFill) +
    `<g ${inHead}><rect x="0" y="0" width="200" height="200" fill="url(#roll)" opacity=".62"/><ellipse cx="82" cy="56" rx="26" ry="15" fill="#fff" opacity=".13"/><ellipse cx="${L + 16}" cy="109" rx="14" ry="10" fill="url(#rose)"/><ellipse cx="${R - 16}" cy="109" rx="14" ry="10" fill="url(#rose)"/><ellipse cx="82" cy="${Y + 1}" rx="16" ry="11" fill="${shade}" opacity=".13"/><ellipse cx="118" cy="${Y + 1}" rx="16" ry="11" fill="${shade}" opacity=".17"/></g>` +
    wrinkles + beards[beard].under +
    (extra === 'freckles' ? extras.freckles : '') +
    noseArt + lips[mouth] + beards[beard].over +
    eye(82, 0) + eye(118, 1) + eyebrow(-1) + eyebrow(1) +
    (extra !== 'freckles' && !low && extra !== 'goggles' && extra !== 'earrings' ? extras[extra] : '') +
    (show ? `<g ${under}>${hair.front}</g>` : '') +
    (extra === 'earrings' ? extras.earrings : '') +
    (extra === 'goggles' && hat === 'none' ? extras.goggles : '') +
    top.front
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${close ? '34 14 132 132' : '11 4 178 178'}"><defs>${p.defs}</defs>${art}</svg>`
}
