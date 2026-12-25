import { useSyncExternalStore } from 'react'
import { load, save } from '../storage/local'
import { portraitOf } from './cast'
import { AGES, BACKDROPS, BEARDS, CLOTHES, EXTRAS, EYES, FACES, HAIR, HAIR_COLOURS, HATS, MOUTHS, NOSES, OUTFITS, SKINS, type AvatarSpec } from './portrait'
import { OPENINGS, openingById } from './openings'
import { ROSTER, rosterBot } from './roster'
import { ELO_MAX, ELO_MIN, STYLES, type Bot, type Style } from './types'

export const NAME_MAX = 24

const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]

/** Half of all people wear no hat, and so on, so that surprises look like somebody you could meet. */
export const randomAvatar = (rng = Math.random): AvatarSpec => {
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rng() * list.length)]
  const some = <T extends object>(set: T, often: number) => (rng() < often ? pick(keys(set).slice(1)) : keys(set)[0])
  const age = pick(keys(AGES))
  return {
    face: age === 'young' ? 'young' : pick(keys(FACES).filter((f) => f !== 'young')),
    age,
    skin: pick(SKINS),
    hair: pick(keys(HAIR)),
    hairColour: age === 'older' ? pick(HAIR_COLOURS.slice(7, 10)) : pick(HAIR_COLOURS.slice(0, 7)),
    eyes: pick(keys(EYES)),
    nose: pick(keys(NOSES)),
    mouth: pick(keys(MOUTHS)),
    beard: age === 'young' ? 'none' : some(BEARDS, 0.35),
    hat: some(HATS, 0.4),
    outfit: pick(keys(OUTFITS)),
    colour: pick(CLOTHES),
    extra: some(EXTRAS, 0.5),
    backdrop: pick(BACKDROPS),
  }
}

/** Always the same numbers for the same text. */
const seeded = (text: string) => {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296
  }
}
/** Bots made before people were drawn keep their hat and expression where there is one like it. */
const OLD: Record<string, Partial<AvatarSpec>> = {
  dots: { eyes: 'calm' }, wide: { eyes: 'bright' }, sleepy: { eyes: 'sleepy' }, happy: { eyes: 'kind' }, angry: { eyes: 'stern' }, side: { eyes: 'sly' }, wink: { eyes: 'wink' }, lashes: { eyes: 'lashes' }, robot: { eyes: 'calm' },
  smile: { mouth: 'smile' }, grin: { mouth: 'grin' }, flat: { mouth: 'serious' }, frown: { mouth: 'frown' }, smirk: { mouth: 'smirk' }, open: { mouth: 'open' }, tongue: { mouth: 'laugh' },
  crown: { hat: 'crown' }, pirate: { hat: 'pirate' }, cap: { hat: 'cap' }, bowler: { hat: 'bowler' }, chef: { hat: 'chef' }, helmet: { hat: 'helmet' }, beanie: { hat: 'beanie' }, top: { hat: 'top' }, nurse: { hat: 'nurse' }, sleuth: { hat: 'fedora' }, cowboy: { hat: 'cowboy' }, pharaoh: { hat: 'nemes' }, hood: { hat: 'hood' }, bun: { hair: 'bun' }, curls: { hair: 'curly' },
  glasses: { extra: 'round' }, monocle: { extra: 'monocle' }, moustache: { beard: 'moustache' }, beard: { beard: 'full' }, patch: { extra: 'patch' }, scarf: { extra: 'scarf' }, freckles: { extra: 'freckles' }, bowtie: { extra: 'bow' }, pearls: { extra: 'pearls' },
}

export function readAvatar(raw: unknown, id: string): AvatarSpec {
  const a = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  if (typeof a.body === 'string') {
    const person = { ...randomAvatar(seeded(id)), hat: 'none', beard: 'none', extra: 'none' } as AvatarSpec
    for (const k of ['eyes', 'mouth', 'hat', 'extra']) if (typeof a[k] === 'string' && Object.hasOwn(OLD, a[k])) Object.assign(person, OLD[a[k]])
    return person
  }
  const d = portraitOf('sparring')
  const key = <K extends keyof AvatarSpec>(set: object, k: K) => (typeof a[k] === 'string' && Object.hasOwn(set, a[k]) ? (a[k] as AvatarSpec[K]) : d[k])
  const colour = (list: string[], k: 'skin' | 'hairColour' | 'colour' | 'backdrop') => (list.includes(a[k] as string) ? (a[k] as string) : d[k])
  return {
    face: key(FACES, 'face'), age: key(AGES, 'age'), skin: colour(SKINS, 'skin'), hair: key(HAIR, 'hair'), hairColour: colour(HAIR_COLOURS, 'hairColour'),
    eyes: key(EYES, 'eyes'), nose: key(NOSES, 'nose'), mouth: key(MOUTHS, 'mouth'), beard: key(BEARDS, 'beard'), hat: key(HATS, 'hat'),
    outfit: key(OUTFITS, 'outfit'), colour: colour(CLOTHES, 'colour'), extra: key(EXTRAS, 'extra'), backdrop: colour(BACKDROPS, 'backdrop'),
  }
}

/** Turns whatever was in storage into a valid bot, or null when it is beyond repair. */
export function readBot(raw: unknown): Bot | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  const name = typeof r.name === 'string' ? r.name.trim().slice(0, NAME_MAX) : ''
  if (typeof r.id !== 'string' || !r.id || !name) return null
  const num = (v: unknown, min: number, max: number, or: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : or
  return {
    id: r.id,
    name,
    elo: Math.round(num(r.elo, ELO_MIN, ELO_MAX, 1000)),
    style: STYLES.includes(r.style as Style) ? (r.style as Style) : 'balanced',
    openings: Array.isArray(r.openings) ? r.openings.filter((o) => typeof o === 'string' && openingById(o)) : [],
    chattiness: num(r.chattiness, 0, 1, 0.5),
    about: '',
    avatar: readAvatar(r.avatar, r.id),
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

/** For saved games, which only know names. */
export const botNamed = (name: string): Bot | undefined => ROSTER.find((b) => b.name === name) ?? mine.find((b) => b.name === name)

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
  avatar: portraitOf('sparring'),
})
