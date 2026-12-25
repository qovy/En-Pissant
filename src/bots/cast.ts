import type { AvatarSpec } from './portrait'

type Row = [
  face: AvatarSpec['face'], age: AvatarSpec['age'], skin: string, hair: AvatarSpec['hair'], hairColour: string, eyes: AvatarSpec['eyes'], nose: AvatarSpec['nose'],
  mouth: AvatarSpec['mouth'], beard: AvatarSpec['beard'], hat: AvatarSpec['hat'], outfit: AvatarSpec['outfit'], colour: string, extra: AvatarSpec['extra'], backdrop: string,
]

/** What everybody looks like: the bots, weakest first, and then the coaches. */
const ROWS: Record<string, Row> = {
  dribble: ['young', 'young', '#f0c3a2', 'messy', '#c08a45', 'bright', 'small', 'laugh', 'none', 'none', 'tee', '#e3a72b', 'freckles', '#8fb3c4'],
  puddles: ['young', 'young', '#cf9468', 'fringe', '#1d1a1c', 'worried', 'small', 'smile', 'none', 'beanie', 'jumper', '#e3a72b', 'scarf', '#2b3a55'],
  'wee-angus': ['round', 'young', '#f7d9c4', 'quiff', '#b14a24', 'stern', 'small', 'grin', 'none', 'none', 'track', '#3f7350', 'freckles', '#a3b88c'],
  'nana-bunting': ['round', 'older', '#f7d9c4', 'bun', '#f0ede8', 'kind', 'small', 'smile', 'none', 'none', 'jumper', '#8d3a5e', 'half', '#b9a5c9'],
  'leaky-pete': ['square', 'adult', '#e2ab84', 'short', '#38261d', 'wink', 'broad', 'smirk', 'moustache', 'cap', 'overalls', '#2f4a6d', 'none', '#5c2f2a'],
  'juniper-squat': ['heart', 'adult', '#8d5a38', 'braids', '#1d1a1c', 'sly', 'broad', 'smirk', 'none', 'beanie', 'coat', '#7d8a45', 'none', '#2f4b3a'],
  'brother-lemon': ['round', 'older', '#e2ab84', 'tonsure', '#7d7a7b', 'kind', 'broad', 'smile', 'none', 'none', 'habit', '#8a6a4b', 'none', '#c9a45c'],
  'captain-bilge': ['square', 'adult', '#cf9468', 'wavy', '#1d1a1c', 'stern', 'hooked', 'grin', 'full', 'pirate', 'coat', '#1f2937', 'patch', '#23484d'],
  'gerty-gusset': ['long', 'adult', '#6b4229', 'slick', '#1d1a1c', 'lashes', 'straight', 'serious', 'none', 'none', 'gown', '#6a4c93', 'pearls', '#c9a45c'],
  'professor-flask': ['long', 'older', '#f0c3a2', 'wild', '#c9c6c3', 'bright', 'long', 'open', 'none', 'none', 'lab', '#2f7f86', 'round', '#4b2c4d'],
  'goldie-locke': ['oval', 'adult', '#f7d9c4', 'wavy', '#e2bd74', 'wink', 'small', 'grin', 'none', 'none', 'waistcoat', '#2f7f86', 'freckles', '#5a4320'],
  tinkle: ['heart', 'adult', '#f0c3a2', 'puffs', '#3f6d8f', 'bright', 'small', 'laugh', 'none', 'none', 'gown', '#3b6ea5', 'earrings', '#4b2c4d'],
  'barrel-bev': ['round', 'adult', '#f0c3a2', 'bob', '#b14a24', 'calm', 'broad', 'grin', 'none', 'none', 'overalls', '#8d3a5e', 'earrings', '#c9a45c'],
  'sir-trickle': ['long', 'adult', '#f0c3a2', 'short', '#8f5c30', 'worried', 'long', 'serious', 'goatee', 'helmet', 'armour', '#2f4a6d', 'none', '#3b3a40'],
  'mellow-yolanda': ['round', 'older', '#8d5a38', 'bob', '#c9c6c3', 'sleepy', 'broad', 'smile', 'none', 'straw', 'shirt', '#e3a72b', 'none', '#a3b88c'],
  'duke-of-drizzle': ['long', 'older', '#f7d9c4', 'slick', '#7d7a7b', 'stern', 'hooked', 'frown', 'handlebar', 'top', 'suit', '#1f2937', 'monocle', '#2b3a55'],
  'inspector-drip': ['oval', 'adult', '#cf9468', 'bob', '#38261d', 'sly', 'straight', 'serious', 'none', 'fedora', 'coat', '#8a6a4b', 'none', '#23484d'],
  'hilda-dam': ['square', 'adult', '#f7d9c4', 'tail', '#e2bd74', 'calm', 'straight', 'serious', 'none', 'hard', 'shirt', '#d0702f', 'square', '#2f4b3a'],
  'nurse-pan': ['oval', 'older', '#b0764b', 'bun', '#38261d', 'kind', 'broad', 'smile', 'none', 'nurse', 'scrubs', '#2f7f86', 'stethoscope', '#d69a7c'],
  'rusty-faucet': ['square', 'older', '#e2ab84', 'thinning', '#b14a24', 'stern', 'broad', 'serious', 'full', 'none', 'overalls', '#6e7681', 'goggles', '#8fb3c4'],
  'madame-cascade': ['round', 'adult', '#8d5a38', 'afro', '#1d1a1c', 'lashes', 'broad', 'red', 'none', 'none', 'gown', '#b03a35', 'earrings', '#4b2c4d'],
  'yellow-bill': ['long', 'adult', '#cf9468', 'messy', '#8f5c30', 'sly', 'straight', 'smirk', 'stubble', 'cowboy', 'shirt', '#8a6a4b', 'none', '#5c2f2a'],
  'cath-etter': ['heart', 'adult', '#e2ab84', 'long', '#1d1a1c', 'calm', 'straight', 'smirk', 'none', 'none', 'lab', '#3f7350', 'square', '#d69a7c'],
  'abbot-amber': ['long', 'older', '#6b4229', 'bald', '#c9c6c3', 'sleepy', 'long', 'serious', 'long', 'none', 'habit', '#5b3a22', 'none', '#5a4320'],
  'countess-chamberpot': ['heart', 'adult', '#f7d9c4', 'bun', '#a83e5b', 'lashes', 'long', 'red', 'none', 'tiara', 'gown', '#6a4c93', 'pearls', '#5c2f2a'],
  'the-sphinkter': ['oval', 'adult', '#b0764b', 'bald', '#1d1a1c', 'lashes', 'straight', 'serious', 'goatee', 'nemes', 'gown', '#e3a72b', 'none', '#d69a7c'],
  'baron-goldstream': ['square', 'older', '#f0c3a2', 'parted', '#c9c6c3', 'sleepy', 'broad', 'serious', 'moustache', 'bowler', 'suit', '#1f2937', 'bow', '#2f4b3a'],
  'golden-flush': ['oval', 'adult', '#4b2e1e', 'short', '#1d1a1c', 'stern', 'straight', 'serious', 'none', 'crown', 'royal', '#e3a72b', 'none', '#3b3a40'],
  trickle: ['oval', 'adult', '#b0764b', 'curly', '#38261d', 'kind', 'broad', 'grin', 'none', 'none', 'track', '#2f7f86', 'whistle', '#2b3a55'],
  splash: ['square', 'adult', '#e2ab84', 'buzz', '#38261d', 'stern', 'broad', 'serious', 'handlebar', 'officer', 'uniform', '#3f7350', 'none', '#3b3a40'],
  drizzle: ['long', 'older', '#f0c3a2', 'thinning', '#f0ede8', 'kind', 'long', 'smile', 'long', 'flat', 'waistcoat', '#8a6a4b', 'round', '#23484d'],
  siphon: ['heart', 'adult', '#cf9468', 'quiff', '#1d1a1c', 'sly', 'straight', 'smirk', 'none', 'none', 'suit', '#6a4c93', 'monocle', '#4b2c4d'],
  sparring: ['oval', 'adult', '#e2ab84', 'short', '#5f3c25', 'calm', 'straight', 'smile', 'none', 'none', 'hoodie', '#6e7681', 'none', '#2b3a55'],
}

export const portraitOf = (id: string): AvatarSpec => {
  const [face, age, skin, hair, hairColour, eyes, nose, mouth, beard, hat, outfit, colour, extra, backdrop] = ROWS[id] ?? ROWS.sparring
  return { face, age, skin, hair, hairColour, eyes, nose, mouth, beard, hat, outfit, colour, extra, backdrop }
}
export const CAST = Object.keys(ROWS)
