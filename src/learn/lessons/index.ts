import type { Lesson, Section } from '../types'
import { first } from './first'
import { rules } from './rules'
import { basics } from './basics'
import { tactics } from './tactics'
import { mates } from './mates'
import { endgames } from './endgames'
import { strategy } from './strategy'
import { openings } from './openings'
import { advanced } from './advanced'

/** The whole path, from the first square to master ideas. */
export const SECTIONS: Section[] = [first, rules, basics, tactics, mates, endgames, strategy, openings, advanced]
export const LESSONS: Lesson[] = SECTIONS.flatMap((s) => s.lessons)
export const findLesson = (id: string) => LESSONS.find((l) => l.id === id)
