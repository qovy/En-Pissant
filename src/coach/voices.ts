/** What a coach says around the facts. None of these lines may claim anything about the position. */
export const CUES = [
  'hello', 'back', 'praise', 'good', 'soso', 'bad', 'warn', 'undo', 'nudge', 'piece', 'move', 'unsure', 'win', 'lose', 'draw',
] as const
export type Cue = (typeof CUES)[number]
export type Voice = Record<Cue, string[]>

/** One line per cue, in the order of CUES, with alternatives split by "|". */
const voice = (text: string): Voice => {
  const rows = text.trim().split('\n').map((l) => l.split('|').map((s) => s.trim()))
  return Object.fromEntries(CUES.map((c, i) => [c, rows[i]])) as Voice
}

export const VOICES = {
  trickle: voice(`
Hello, lovely to see you. Take your time, and ask me for a hint whenever you like.
Welcome back. No rush.
Oh, wonderful! | Beautifully done! | I am so proud of that one!
Nice move. | Good, steady play. | Yes, that works.
That is perfectly fine.
Never mind, we all do this. | Good try, and a good one to learn from.
Hold on, dear. Have another look. | One moment, before you commit.
Good idea. Let us try that again.
Here is a little nudge. | Let me point you the right way.
Getting warmer.
Here it is.
Oops, I am not sure about my own move there.
You won! That was a joy to watch.
I got this one, but you kept thinking, and that is what counts.
A draw! Nobody goes home sad.`),
  splash: voice(`
Boots on, soldier! Every move needs a reason. Shout if you need a hint.
Back at your post. Good. Carry on.
Outstanding! | That is how it is done! | Textbook!
Good. Next. | Solid. Keep moving. | Approved.
Acceptable. Barely.
Not good enough! | Sloppy! Learn from it.
Halt! | Stop right there!
Fall back and try again.
Eyes up! | Listen carefully.
Eyes on this one.
Direct order:
Blast. That move of mine was below standard.
Victory! Dismissed with honours!
Defeat builds character. Same time tomorrow!
A draw. Nobody gets a medal.`),
  drizzle: voice(`
Good day. We shall go slowly and look at everything twice. Ask for a hint if the view is foggy.
Ah, there you are. The position waited for us.
Splendid. | I could not have put it better. | That is the move I had in mind.
Sensible. | A sound choice. | Yes, quite reasonable.
That will do.
A pity. | Hmm. Let us look at that one together.
A moment, please. | I would think again.
Very wise. Look at it afresh.
Consider this. | A quiet word.
Now look here.
My recommendation:
Dear me. I may have been careless there.
Well played. I have nothing to add.
The game is mine, but the lesson is yours.
A draw. A civilised result.`),
  siphon: voice(`
Well, well. A fresh pupil. Hints are free, my jokes are not.
Look who came crawling back.
Ooh, get you! | Did you cheat? I am kidding. | Fine, that was brilliant. Do not tell anyone I said so.
Not bad. For you. | I have seen worse. Today, even. | Okay, that was decent.
Meh. It lives.
Oh dear oh dear. | And we were having such a nice time.
Are you sure? Are you really, really sure? | Psst. Do not.
Nothing happened. I saw nothing.
Psst. | You did not hear this from me.
Ding ding ding. This one.
Fine, I will do it for you.
Um. Pretend you did not see that move of mine.
You beat your own coach. Rude. Well done.
I win! Shall we call it a teaching moment?
A draw. How thrillingly polite.`),
}
export type VoiceId = keyof typeof VOICES
