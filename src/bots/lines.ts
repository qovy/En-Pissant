/** Everything a bot can react to. Each is only used when it has really happened on the board. */
export const EVENTS = [
  'hello', // the game starts
  'chatter', // nothing special is going on
  'capture', // the bot takes a piece worth 3 or more
  'ouch', // the player takes a piece worth 3 or more
  'check', // the bot gives check
  'blunder', // the player's move lost at least 2 pawns, by the engine's count
  'ahead', // the bot is clearly winning for the first time
  'behind', // the bot is clearly losing for the first time
  'win',
  'lose',
  'draw',
] as const
export type ChatEvent = (typeof EVENTS)[number]
export type Lines = Record<ChatEvent, string[]>

/** Reads eleven rows in the order above. Alternatives are split with "|". */
export function lines(text: string): Lines {
  const rows = text.trim().split('\n').map((r) => r.split('|').map((s) => s.trim()))
  return Object.fromEntries(EVENTS.map((e, i) => [e, rows[i]])) as Lines
}
