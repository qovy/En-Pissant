import { ROSTER } from '../bots/roster'
import type { Learnt } from '../learn/progress'
import { dailyStreak, type Progress } from '../puzzles/progress'
import type { Digests } from '../report/digest'
import { activeStreak, beaten, settled, starsOf, type Career, type Feat } from './career'

export interface Facts {
  career: Career
  puzzles: Progress
  learnt: Learnt
  digests: Digests
  now: number
}
export type Metal = 'bronze' | 'silver' | 'gold'
export interface Medal {
  id: string
  group: 'Playing' | 'Special wins' | 'Puzzles' | 'Learning'
  title: string
  text: string
  metal: Metal
  /** Name of the picture on it, see Medal.tsx. */
  icon: string
  need: number
  have: (f: Facts) => number
}

export const LESSON_COUNT = 85
const feat = (id: Feat, title: string, text: string, metal: Metal, icon: string): Medal => ({
  id, group: 'Special wins', title, text, metal, icon, need: 1, have: (f) => f.career.feats[id] ?? 0,
})
/** The same medal in growing sizes. */
const row = (group: Medal['group'], icon: string, have: Medal['have'], steps: [id: string, need: number, metal: Metal, title: string, text: string][]): Medal[] =>
  steps.map(([id, need, metal, title, text]) => ({ id, group, title, text, metal, icon, need, have }))
const count = (o: object) => Object.keys(o).length
const rated = (f: Facts) => (settled(f.career.rating) || f.career.top ? Math.max(f.career.top, 0) : 0)

export const MEDALS: Medal[] = [
  ...row('Playing', 'swords', (f) => beaten(f.career), [
    ['beat-1', 1, 'bronze', 'First blood', 'Beat a bot'],
    ['beat-5', 5, 'bronze', 'Warming up', 'Beat 5 different bots'],
    ['beat-14', 14, 'silver', 'Halfway house', 'Beat 14 different bots'],
    ['beat-all', ROSTER.length, 'gold', 'Nobody left', `Beat all ${ROSTER.length} bots`],
  ]),
  ...row('Playing', 'star', (f) => ROSTER.filter((b) => starsOf(f.career.versus[b.id]) === 3).length, [
    ['stars-1', 1, 'bronze', 'Both sides of the board', 'Earn all three stars from one bot'],
    ['stars-10', 10, 'gold', 'Thirty stars', 'Earn all three stars from 10 bots'],
  ]),
  ...row('Playing', 'trending', rated, [
    ['rating-1000', 1000, 'bronze', 'Four figures', 'Reach a settled rating of 1000'],
    ['rating-1500', 1500, 'silver', 'Club strength', 'Reach a settled rating of 1500'],
    ['rating-2000', 2000, 'gold', 'Expert', 'Reach a settled rating of 2000'],
  ]),
  ...row('Playing', 'flame', (f) => activeStreak(f.career, f.now), [
    ['streak-3', 3, 'bronze', 'Getting regular', 'Reach a daily goal 3 days in a row'],
    ['streak-7', 7, 'silver', 'A full week', 'Reach a daily goal 7 days in a row'],
    ['streak-30', 30, 'gold', 'Unstoppable flow', 'Reach a daily goal 30 days in a row'],
  ]),
  feat('en-passant', 'En Pissant', 'Win a rated game in which you took en passant', 'gold', 'drop'),
  feat('black', 'Second mover', 'Win a rated game as Black', 'bronze', 'moon'),
  feat('fast', 'Short work', 'Checkmate a bot within 20 moves', 'silver', 'zap'),
  feat('giant', 'Giant killer', 'Beat a bot rated 200 above you', 'gold', 'mountain'),
  feat('blitz', 'Quick hands', 'Win with 3 minutes or less on the clock', 'silver', 'timer'),
  feat('long', 'Iron seat', 'Win a game of 60 moves or more', 'silver', 'hourglass'),
  feat('pawn-mate', 'Small but deadly', 'Checkmate with a pawn', 'gold', 'pawn'),
  feat('knight-mate', 'Hoofprint', 'Checkmate with a knight', 'silver', 'knight'),
  feat('underpromotion', 'Modest wishes', 'Win after promoting to something other than a queen', 'gold', 'feather'),
  feat('queenless', 'Who needs her?', 'Win after losing your queen, without making a new one', 'silver', 'queen'),
  ...row('Puzzles', 'puzzle', (f) => f.puzzles.solved, [
    ['puzzles-10', 10, 'bronze', 'Loose pieces', 'Solve 10 puzzles'],
    ['puzzles-100', 100, 'silver', 'Sharp eyes', 'Solve 100 puzzles'],
    ['puzzles-1000', 1000, 'gold', 'Thousand cuts', 'Solve 1000 puzzles'],
  ]),
  ...row('Puzzles', 'target', (f) => f.puzzles.bestStreak, [
    ['run-10', 10, 'bronze', 'On target', 'Solve 10 puzzles in a row'],
    ['run-25', 25, 'gold', 'Cannot miss', 'Solve 25 puzzles in a row'],
  ]),
  ...row('Puzzles', 'timer', (f) => f.puzzles.best['rush-3'], [['rush-20', 20, 'silver', 'In a rush', 'Solve 20 in a 3-minute rush']]),
  ...row('Puzzles', 'heart', (f) => f.puzzles.best.survival, [['survival-25', 25, 'gold', 'Survivor', 'Solve 25 in survival']]),
  ...row('Puzzles', 'calendar', (f) => dailyStreak(f.puzzles, f.now), [['daily-7', 7, 'silver', 'Daily regular', 'Try the daily puzzle 7 days in a row']]),
  ...row('Learning', 'cap', (f) => count(f.learnt.lessons), [
    ['lessons-1', 1, 'bronze', 'First lesson', 'Finish a lesson'],
    ['lessons-25', 25, 'silver', 'Good student', 'Finish 25 lessons'],
    ['lessons-all', LESSON_COUNT, 'gold', 'Top of the class', `Finish all ${LESSON_COUNT} lessons`],
  ]),
  ...row('Learning', 'crown', (f) => count(f.learnt.endgames), [['endgames-10', 10, 'silver', 'Clean finish', 'Win or hold 10 practice endgames']]),
  ...row('Learning', 'book', (f) => Object.values(f.learnt.lines).filter((l) => l.step > 0).length, [['lines-5', 5, 'silver', 'By heart', 'Still know 5 opening lines when they come back']]),
  ...row('Learning', 'recycle', (f) => Object.values(f.digests).reduce((n, d) => n + d.mistakes.filter((m) => m.step > 0 || m.learnt).length, 0), [
    ['fixed-1', 1, 'bronze', 'Never again', 'Put one of your own mistakes right'],
    ['fixed-25', 25, 'gold', 'Lessons learnt', 'Put 25 of your own mistakes right'],
  ]),
  ...row('Learning', 'gem', (f) => Object.values(f.digests).reduce((n, d) => Math.max(n, d.phases.reduce((m, [, k]) => m + k, 0) >= 20 ? d.accuracy : 0), 0), [
    ['accuracy-90', 90, 'gold', 'Polished', 'Play 20 moves or more in a game with an accuracy of 90'],
  ]),
]

export const earnedNow = (f: Facts) => MEDALS.filter((m) => !f.career.medals[m.id] && m.have(f) >= m.need)
