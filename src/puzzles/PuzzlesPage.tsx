import { findBot } from '../bots/custom'
import { Hub } from './Hub'
import { RacePage } from './RacePage'
import { RACES, type RaceKind } from './progress'
import { THEMES } from './themes'
import { Trainer } from './Trainer'

/** The part of the address after "puzzles/" says what to do. Anything unknown leads to the overview. */
export function PuzzlesPage({ mode }: { mode: string | null }) {
  if (mode === 'rated' || mode === 'daily' || mode === 'again' || mode === 'practise') return <Trainer mode={mode} />
  if (mode?.startsWith('theme-') && THEMES[mode.slice(6)]) return <Trainer mode="theme" theme={mode.slice(6)} />
  if (RACES.includes(mode as RaceKind)) return <RacePage kind={mode as RaceKind} />
  const bot = mode?.startsWith('battle-') ? findBot(mode.slice(7)) : null
  if (bot) return <RacePage kind="battle" bot={bot} />
  return <Hub />
}
