import type { AvatarSpec } from './avatarParts'

export const STYLES = ['balanced', 'aggressive', 'defensive', 'trappy', 'grinder'] as const
export type Style = (typeof STYLES)[number]

export const STYLE_INFO: Record<Style, { name: string; about: string }> = {
  balanced: { name: 'All-rounder', about: 'Plays the position, with no special taste.' },
  aggressive: { name: 'Aggressive', about: 'Likes checks, captures and moving towards your king.' },
  defensive: { name: 'Defensive', about: 'Castles early and keeps pieces close to its king.' },
  trappy: { name: 'Trappy', about: 'Prefers moves that look harmless but hide something.' },
  grinder: { name: 'Endgame grinder', about: 'Swaps pieces off and plays its best chess at the end.' },
}

export const ELO_MIN = 200
export const ELO_MAX = 3200

export interface Bot {
  id: string
  name: string
  avatar: AvatarSpec
  elo: number
  style: Style
  /** Ids from openings.ts. */
  openings: string[]
  /** 0 never speaks, 1 comments on nearly everything. */
  chattiness: number
  /** One or two sentences on who this is. Empty for custom bots. */
  about: string
}
