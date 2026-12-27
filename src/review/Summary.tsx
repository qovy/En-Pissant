import type { Color } from '../core/types'
import { GRADE_INFO, GRADES, type Grade } from './grade'
import type { Review } from './review'

export function Sign({ grade, className = '' }: { grade: Grade; className?: string }) {
  const { sign, colour } = GRADE_INFO[grade]
  return (
    <span
      aria-hidden="true"
      style={{ background: colour }}
      className={`inline-grid size-6 shrink-0 place-items-center rounded-full text-xs leading-none font-extrabold text-[#1c140a] ${className}`}
    >
      {sign}
    </span>
  )
}

/** Accuracy and a count of every kind of move, for both sides. */
export function Summary({ review, names }: { review: Review; names: Record<Color, string> }) {
  const count = (g: Grade, side: Color) => review.graded.filter((x, i) => x?.grade === g && review.sideOf(i) === side).length
  const accuracy = (side: Color) => {
    const a = review.accuracy(side)
    return a === null ? '–' : a.toFixed(1)
  }
  return (
    <section aria-label="Summary" data-testid="summary" className="rounded-lg bg-panel p-4 wide:bg-raised">
      <table className="w-full table-fixed text-center">
        <thead>
          <tr>
            <th className="truncate px-1 pb-1 font-semibold">{names.w}</th>
            <th className="w-32 pb-1 text-sm font-normal text-muted">Accuracy</th>
            <th className="truncate px-1 pb-1 font-semibold">{names.b}</th>
          </tr>
          <tr className="text-3xl font-extrabold text-gold tabular-nums">
            <td className="pb-2" data-testid="accuracy-w">
              {accuracy('w')}
            </td>
            <td />
            <td className="pb-2" data-testid="accuracy-b">
              {accuracy('b')}
            </td>
          </tr>
        </thead>
        <tbody>
          {GRADES.filter((g) => !['book', 'forced'].includes(g) || count(g, 'w') + count(g, 'b')).map((g) => (
            <tr key={g} className="h-9 tabular-nums odd:bg-ground/30">
              <td className="font-semibold">{count(g, 'w')}</td>
              <th scope="row" className="font-normal">
                <span className="flex items-center gap-2 text-left text-sm">
                  <Sign grade={g} /> {GRADE_INFO[g].many}
                </span>
              </th>
              <td className="font-semibold">{count(g, 'b')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <details className="mt-1 text-sm text-muted">
        <summary className="flex min-h-11 items-center font-medium">How is this worked out?</summary>
        <p>
          Stockfish scores the position before and after each move, and the score is turned into a chance of winning. A move
          that gives away 5 percentage points or more is an inaccuracy, 10 a mistake and 15 a blunder. A brilliant move gives
          up real material and still works. Accuracy uses the method Lichess publishes: moves in sharp moments count for more.
          Longer thinking can change a close verdict.
        </p>
      </details>
    </section>
  )
}
