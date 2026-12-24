import type { Color } from '../core/types'
import { load, save } from '../storage/local'

export interface Prefs {
  opponent: 'local' | 'bot' | 'rating'
  botId: string
  elo: number
  color: Color | 'random'
  time: string
  minutes: string
  increment: string
}

const DEFAULTS: Prefs = {
  opponent: 'local', botId: 'puddles', elo: 1000, color: 'w', time: '600+0', minutes: '15', increment: '10',
}

export function readPrefs(): Prefs {
  const saved: Record<string, unknown> = load('new-game') ?? {}
  const out: Record<string, unknown> = { ...DEFAULTS }
  for (const [k, v] of Object.entries(DEFAULTS)) if (typeof saved[k] === typeof v) out[k] = saved[k]
  const p = out as unknown as Prefs
  if (!['local', 'bot', 'rating'].includes(p.opponent)) p.opponent = 'local'
  return p
}

export const writePrefs = (p: Prefs) => save('new-game', p)

