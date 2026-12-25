import { CoordinatesPage } from './CoordinatesPage'
import { CoursePage, CoursesPage } from './CoursesPage'
import { findCourse } from './courses'
import { DrillPage, DrillsPage } from './DrillsPage'
import { findDrill } from './drills'
import { ExplorerPage } from './ExplorerPage'
import { LearnHub } from './LearnHub'
import { LessonPage } from './LessonPage'
import { findLesson } from './lessons'
import { LineTrainer } from './LineTrainer'

/** Addresses such as #/learn/pin, #/learn/endgame-rook or #/learn/line-italian-1. */
export function LearnPage({ what }: { what: string | null }) {
  const lesson = what && findLesson(what)
  if (lesson) return <LessonPage key={what} lesson={lesson} />
  if (what === 'coordinates') return <CoordinatesPage />
  if (what === 'courses') return <CoursesPage />
  if (what === 'drills') return <DrillsPage />
  if (what === 'explorer') return <ExplorerPage />
  if (what === 'repeat') return <LineTrainer />
  const [, kind, id] = /^(endgame|opening|line)-(.+)$/.exec(what ?? '') ?? []
  const drill = kind === 'endgame' && findDrill(id)
  if (drill) return <DrillPage key={id} drill={drill} />
  const course = kind === 'opening' && findCourse(id)
  if (course) return <CoursePage course={course} />
  if (kind === 'line') return <LineTrainer key={id} id={id} />
  return <LearnHub />
}
