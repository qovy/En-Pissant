import { DEFAULT, GOLD, type Look } from './look'

/** Whole styles to start from. */
const make = (id: string, name: string, change: Partial<Look>) => ({ id, name, look: { ...DEFAULT, ...GOLD, ...change } })
const both = (set: string) => ({ white: set, black: set })

export const READY: { id: string; name: string; look: Look }[] = [
  { id: 'classic', name: 'Classic green', look: DEFAULT },
  make('signature', 'Signature gold', {}),
  make('house', 'House gold', { ...both('house'), board: 'house' }),
  make('club', 'Club evening', { ...both('tournament'), board: 'walnut', theme: 'coffee', capture: 'none', mate: 'topple', sounds: 'wood' }),
  make('throne', 'Throne room', { ...both('throne'), board: 'bathroom', theme: 'lemon', back: 'drops', capture: 'splash', mate: 'flood', sounds: 'throne', move: 'hop', speed: 260 }),
  make('neon', 'Night drive', { ...both('neon'), board: 'arcade', theme: 'arcade', back: 'stars', capture: 'sparks', mate: 'lightning', sounds: 'space' }),
  make('pixel', 'Eight bits', { ...both('pixel'), board: 'pixel', theme: 'forest', back: 'checks', capture: 'pixels', mate: 'fireworks', sounds: 'arcade', move: 'hop', speed: 230, corners: 0 }),
  make('paper', 'Clean paper', { ...both('block'), board: 'slate', theme: 'daylight', capture: 'none', mate: 'shockwave', sounds: 'soft' }),
  make('castle', 'Siege', { ...both('court'), board: 'castle', theme: 'graphite', capture: 'shatter', mate: 'topple', sounds: 'drums' }),
  make('marble', 'Museum', { ...both('marble'), board: 'carrara', theme: 'paper', coords: 'frame', capture: 'shatter', mate: 'spotlight', sounds: 'stone' }),
  make('space', 'Deep space', { ...both('robots'), board: 'galaxy', theme: 'midnight', back: 'stars', capture: 'ripple', mate: 'shockwave', sounds: 'space' }),
  make('sketch', 'Sketchbook', { ...both('sketch'), board: 'parchment', theme: 'peach', capture: 'smoke', mate: 'confetti', sounds: 'keys' }),
  make('candy', 'Sweet shop', { ...both('candy'), board: 'blossom', theme: 'rose', back: 'bubbles', capture: 'hearts', mate: 'confetti', sounds: 'glass', move: 'spring', speed: 260 }),
  make('ocean', 'Glass sea', { ...both('ice'), board: 'ocean', theme: 'deep-sea', back: 'waves', capture: 'ripple', mate: 'shockwave', sounds: 'glass' }),
  make('gold', 'Solid gold', { ...both('gilded'), board: 'gilded', theme: 'black', coords: 'frame', capture: 'splash', mate: 'flood', sounds: 'stone' }),
  make('stained', 'Chapel window', { ...both('stained'), board: 'ebony', theme: 'plum', capture: 'shatter', mate: 'spotlight', sounds: 'glass' }),
]
