import type { GameState } from '../core/game'
import { VALUE } from '../core/material'
import type { Color } from '../core/types'
import type { Rng } from './brain'
import { lines, type ChatEvent, type Lines } from './lines'
import { rosterBot } from './roster'
import type { Bot, Style } from './types'

/** Voices for bots people make themselves, one for each playing style. */
const VOICES: Record<Style, Lines> = {
  balanced: lines(`
Hello. Good luck. | Hi there. Ready when you are.
I like where this is going. | Interesting position. | Hm. Let me think about that.
I will take that, thanks. | Got one.
Good capture. | Ouch.
Check.
I think that was a slip.
I like my position.
You have the upper hand here.
Good game. That was fun.
Well played. You earned that.
A draw. Fair enough.`),
  aggressive: lines(`
Let us get straight to the fighting. | Hope your king can run.
I only know one direction. | Sitting still is boring. | Your king looks lonely.
Boom. | Gone!
Fine. I have more. | You will pay for that.
Check! Run!
You left the gate open!
This is what I came for.
All right, now I am angry.
Smashed it. Again?
Argh! Good fight.
A draw? I wanted blood.`),
  defensive: lines(`
Hello. I will be over here, behind my pawns. | Take your time. I am comfortable.
Safety first. | Everything is protected. I checked twice. | No need to rush out there.
That was too close to my king. | Thank you. Tidier now.
Oh no, my wall. | That was guarding something.
Check. Just being careful.
You left something undefended.
All safe, and a bit more.
There is a gap in my wall.
The wall held.
You found the way in. Well done.
Nobody got hurt. Lovely.`),
  trappy: lines(`
Welcome. Nothing suspicious here. | Go on, make yourself at home.
What a harmless little move. | I would look twice, if I were you. | Everything is exactly as it seems.
Thank you for stopping by. | Snap.
Hm. That was bait. Mostly. | You were not meant to see that.
Check. Surprise.
And in you walked.
It is all going to plan.
My plan has a hole in it.
You never saw it coming.
You saw through everything. Impressive.
We outfoxed each other.`),
  grinder: lines(`
Settle in. This may take a while. | Hello. See you in the endgame.
Fewer pieces, please. | Small edges add up. | I can do this all day.
One less. | Simpler already.
That is fine. It gets quieter now. | Noted.
Check.
That will matter forty moves from now.
Slowly but surely.
This endgame looks unpleasant for me.
Patience wins again.
You outlasted me. That is rare.
We wore each other out.`),
}

export const linesOf = (bot: Bot): Lines => rosterBot(bot.id)?.lines ?? VOICES[bot.style]

/** What just happened on the board that the bot could remark on. */
export function boardEvent(before: GameState, now: GameState, side: Color): ChatEvent | null {
  if (now.result && !before.result) return now.result.winner === null ? 'draw' : now.result.winner === side ? 'win' : 'lose'
  if (now.plies.length <= before.plies.length) return null
  const last = now.plies.at(-1)!
  const big = !!last.captured && VALUE[last.captured] >= 3
  if (last.color === side) return big ? 'capture' : last.san.endsWith('+') ? 'check' : null
  return big ? 'ouch' : null
}

const EAGER: Record<ChatEvent, number> = {
  hello: 9, win: 9, lose: 9, draw: 9,
  blunder: 1, ahead: 0.9, behind: 0.9, capture: 0.6, ouch: 0.6, check: 0.5, chatter: 0.14,
}

/** Decides whether a bot speaks and what it says, without repeating itself or talking over the game. */
export class Chatter {
  private lastPly = -9
  private used = new Map<ChatEvent, number>()
  /** Engine score for the bot after its own last move. */
  private expected: number | null = null
  private mood: 'level' | 'ahead' | 'behind' = 'level'

  constructor(private bot: Bot, private rng: Rng = Math.random) {}

  say(event: ChatEvent, ply: number): string | null {
    const always = EAGER[event] >= 9
    if (this.bot.chattiness <= 0) return null
    if (!always && (ply - this.lastPly < 3 || this.rng() > this.bot.chattiness * EAGER[event])) return null
    this.lastPly = ply
    const options = linesOf(this.bot)[event]
    // Start at a random line, then go through the rest in turn.
    const n = this.used.get(event) ?? Math.floor(this.rng() * options.length)
    this.used.set(event, n + 1)
    return options[n % options.length]
  }

  /** Looks at the engine's scores around the bot's move. They are what makes "you blundered" true. */
  judge(before: number | null, after: number | null): ChatEvent {
    const expected = this.expected
    this.expected = after
    if (before === null) return 'chatter'
    if (expected !== null && before - expected >= 200 && expected < 700 && before > -200) return 'blunder'
    if (before >= 400 && this.mood !== 'ahead') {
      this.mood = 'ahead'
      return 'ahead'
    }
    if (before <= -400 && this.mood !== 'behind') {
      this.mood = 'behind'
      return 'behind'
    }
    return 'chatter'
  }

  /** After a takeback, old scores no longer describe the game. */
  forget() {
    this.expected = null
    this.mood = 'level'
    this.lastPly = -9
  }
}
