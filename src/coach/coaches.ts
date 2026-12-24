import type { Bot } from '../bots/types'
import { OPENINGS } from '../bots/openings'
import type { VoiceId } from './voices'

export const HELP = ['little', 'some', 'lots'] as const
export type Help = (typeof HELP)[number]

export const HELP_INFO: Record<Help, { name: string; about: string; /** Drop in winning chances, in percent, that sets off a warning. */ warnAt: number }> = {
  little: { name: 'A little', about: 'Steps in only before a disaster. Everything else is there when you ask.', warnAt: 30 },
  some: { name: 'Some', about: 'Explains its moves, points out your mistakes and warns you before serious ones.', warnAt: 18 },
  lots: { name: 'A lot', about: 'Talks about every move, tells you what it is threatening and warns you early.', warnAt: 10 },
}

export interface CoachConfig {
  id: VoiceId
  help: Help
}

export interface CoachInfo extends Omit<Bot, 'elo' | 'id'> {
  id: VoiceId
}

/** Original characters written for En Pissant. */
export const COACHES: CoachInfo[] = [
  {
    id: 'trickle', name: 'Coach Trickle', style: 'balanced', about: 'Warm and patient. Always finds something kind to say.',
    avatar: { body: 'drop', eyes: 'happy', mouth: 'smile', hat: 'cap', extra: 'blush', colour: '#ffc61a', backdrop: '#1e4358' },
  },
  {
    id: 'splash', name: 'Sergeant Splash', style: 'aggressive', about: 'Short orders and high standards. Loves an attack.',
    avatar: { body: 'block', eyes: 'angry', mouth: 'flat', hat: 'helmet', extra: 'moustache', colour: '#8fbf4d', backdrop: '#3a332a' },
  },
  {
    id: 'drizzle', name: 'Old Man Drizzle', style: 'grinder', about: 'Calm and precise. Has seen every endgame twice.',
    avatar: { body: 'bell', eyes: 'sleepy', mouth: 'smile', hat: 'bowler', extra: 'beard', colour: '#5cb9dc', backdrop: '#2f2d5c' },
  },
  {
    id: 'siphon', name: 'Sly Siphon', style: 'trappy', about: 'Cheeky and sarcastic. Teases you, then helps anyway.',
    avatar: { body: 'cat', eyes: 'side', mouth: 'smirk', hat: 'none', extra: 'monocle', colour: '#a783d9', backdrop: '#54274a' },
  },
].map((c) => ({ ...c, openings: OPENINGS.map((o) => o.id), chattiness: 0 }) as CoachInfo)

export const coachInfo = (id: string): CoachInfo => COACHES.find((c) => c.id === id) ?? COACHES[0]

/** The coach as an opponent. It never chats like a bot, because everything it says goes through the lesson. */
export const coachBot = (id: string, elo: number): Bot => {
  const c = coachInfo(id)
  return { ...c, id: `coach-${c.id}`, elo }
}

/** Turns whatever was in storage into valid coaching settings, or null. */
export function readCoach(raw: unknown): CoachConfig | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  return { id: coachInfo(String(r.id)).id, help: HELP.includes(r.help as Help) ? (r.help as Help) : 'some' }
}
