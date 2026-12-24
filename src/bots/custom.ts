import { useSyncExternalStore } from 'react'
import { load, save } from '../storage/local'
import { BACKDROPS, BODIES, COLOURS, EXTRAS, EYES, HATS, MOUTHS, type AvatarSpec } from './avatarParts'
import { OPENINGS, openingById } from './openings'
import { rosterBot } from './roster'
import { ELO_MAX, ELO_MIN, STYLES, type Bot, type Style } from './types'

export const NAME_MAX = 24

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]

export const randomAvatar = (): AvatarSpec => ({
  body: pick(keys(BODIES)),
  eyes: pick(keys(EYES)),
  mouth: pick(keys(MOUTHS)),
  hat: pick(keys(HATS)),
  extra: pick(keys(EXTRAS)),
  colour: pick(COLOURS),
  backdrop: pick(BACKDROPS),
})

/** Turns whatever was in storage into a valid bot, or null when it is beyond repair. */
export function readBot(raw: unknown): Bot | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  const name = typeof r.name === 'string' ? r.name.trim().slice(0, NAME_MAX) : ''
  if (typeof r.id !== 'string' || !r.id || !name) return null
  const num = (v: unknown, min: number, max: number, or: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : or
  const a = (typeof r.avatar === 'object' && r.avatar !== null ? r.avatar : {}) as Record<string, unknown>
  const key = <T extends object>(set: T, v: unknown) => (typeof v === 'string' && Object.hasOwn(set, v) ? (v as keyof T) : keys(set)[0])
  const colour = (list: string[], v: unknown) => (list.includes(v as string) ? (v as string) : list[0])
  return {
    id: r.id,
    name,
    elo: Math.round(num(r.elo, ELO_MIN, ELO_MAX, 1000)),
    style: STYLES.includes(r.style as Style) ? (r.style as Style) : 'balanced',
    openings: Array.isArray(r.openings) ? r.openings.filter((o) => typeof o === 'string' && openingById(o)) : [],
    chattiness: num(r.chattiness, 0, 1, 0.5),
    about: '',
    avatar: {
      body: key(BODIES, a.body),
      eyes: key(EYES, a.eyes),
      mouth: key(MOUTHS, a.mouth),
      hat: key(HATS, a.hat),
      extra: key(EXTRAS, a.extra),
      colour: colour(COLOURS, a.colour),
      backdrop: colour(BACKDROPS, a.backdrop),
    },
  }
}

let mine: Bot[] = (() => {
  const saved = load<unknown>('my-bots')
  return Array.isArray(saved) ? saved.map(readBot).filter((b) => b !== null) : []
})()
const listeners = new Set<() => void>()

function commit(next: Bot[]): boolean {
  mine = next
  listeners.forEach((fn) => fn())
  return save('my-bots', next)
}

/** Adds the bot, or replaces the one with the same id. Returns false if the device refused to store it. */
export const keepBot = (bot: Bot) =>
  commit(mine.some((b) => b.id === bot.id) ? mine.map((b) => (b.id === bot.id ? bot : b)) : [...mine, bot])
export const dropBot = (id: string) => commit(mine.filter((b) => b.id !== id))
export const findBot = (id: string): Bot | undefined => rosterBot(id) ?? mine.find((b) => b.id === id)

export const useMyBots = () =>
  useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, () => mine)

/** The plain opponent behind the rating slider. It knows every opening and says nothing. */
export const sparringPartner = (elo: number): Bot => ({
  id: 'sparring',
  name: 'Sparring partner',
  elo,
  style: 'balanced',
  openings: OPENINGS.map((o) => o.id),
  chattiness: 0,
  about: '',
  avatar: { body: 'round', eyes: 'robot', mouth: 'flat', hat: 'antenna', extra: 'none', colour: '#c3c7cc', backdrop: '#3a332a' },
})
