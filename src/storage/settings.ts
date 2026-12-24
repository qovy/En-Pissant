import { useSyncExternalStore } from 'react'
import { load, save } from './local'

export interface Settings {
  sound: boolean
  volume: number
  showLegal: boolean
  coordinates: boolean
  autoFlip: boolean
  autoQueen: boolean
  confirmResign: boolean
  reduceMotion: boolean
  safeColours: boolean
  botChat: boolean
  /** How many engine lines a review shows. */
  reviewLines: number
  reviewArrows: boolean
}

const DEFAULTS: Settings = {
  sound: true,
  volume: 0.7,
  showLegal: true,
  coordinates: true,
  autoFlip: true,
  autoQueen: false,
  confirmResign: true,
  reduceMotion: false,
  safeColours: false,
  botChat: true,
  reviewLines: 2,
  reviewArrows: true,
}

function read(): Settings {
  const saved: Record<string, unknown> = load('settings') ?? {}
  const out: Record<string, unknown> = { ...DEFAULTS }
  for (const [k, v] of Object.entries(DEFAULTS)) if (typeof saved[k] === typeof v) out[k] = saved[k]
  return out as unknown as Settings
}

let current = read()
const listeners = new Set<() => void>()

export const getSettings = () => current

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  current = { ...current, [key]: value }
  save('settings', current)
  listeners.forEach((fn) => fn())
}

export const useSettings = () =>
  useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, getSettings)
