import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { GRADE_INFO, type Grade } from '../review/grade'

interface Props {
  startFen: string
  sans: string[]
  /** Number of moves played in the position on screen. 0 is the start. */
  at: number
  onGo: (at: number) => void
  /** What a review made of each move. */
  grades?: (Grade | null)[]
}

export function MoveList({ startFen, sans, at, onGo, grades }: Props) {
  const box = useRef<HTMLOListElement>(null)
  const parts = startFen.split(' ')
  const offset = parts[1] === 'b' ? 1 : 0
  const firstNumber = Number(parts[5]) || 1

  useEffect(() => {
    const el = box.current
    const cur = el?.querySelector<HTMLElement>('[aria-current]')
    if (!el) return
    // Scroll only the list, never the page.
    if (!cur) return void el.scrollTo({ left: 0, top: 0 })
    const a = el.getBoundingClientRect()
    const b = cur.getBoundingClientRect()
    el.scrollBy({ left: b.left - a.left - a.width / 2 + b.width / 2, top: b.top - a.top - a.height / 2 + b.height / 2 })
  }, [at, sans.length])

  const rows: { n: number; cells: (number | null)[] }[] = []
  sans.forEach((_, i) => {
    const row = Math.floor((i + offset) / 2)
    rows[row] ??= { n: firstNumber + row, cells: offset && row === 0 ? [null] : [] }
    rows[row].cells.push(i)
  })

  return (
    <ol
      ref={box}
      aria-label="Moves"
      data-testid="moves"
      className="flex min-h-11 items-center gap-1 overflow-x-auto px-2 [scrollbar-width:none] wide:block wide:min-h-20 wide:flex-1 wide:overflow-y-auto wide:p-2 wide:[scrollbar-width:thin]"
    >
      {!sans.length && <li className="px-2 text-muted">Moves will appear here.</li>}
      {rows.map(({ n, cells }) => (
        <li key={n} className="flex shrink-0 items-center gap-1 wide:grid wide:grid-cols-[2.75rem_1fr_1fr] wide:odd:bg-raised/50">
          <span className="pl-2 text-muted tabular-nums">{n}.</span>
          {cells.map((i, k) =>
            i === null ? (
              <span key={k} className="px-2 text-muted">
                …
              </span>
            ) : (
              <button
                key={k}
                type="button"
                onClick={() => onGo(i + 1)}
                aria-current={at === i + 1 ? 'step' : undefined}
                data-grade={grades?.[i] ?? undefined}
                className="min-h-9 rounded-md px-2 text-left font-semibold hover:bg-raised aria-[current]:bg-line aria-[current]:text-ink aria-[current]:shadow-[inset_0_-2px_0_var(--color-muted)]"
              >
                {sans[i]}
                {grades?.[i] && !['good', 'book', 'forced'].includes(grades[i]) && (
                  <span
                    className="ml-1.5 font-extrabold in-aria-[current]:text-inherit!"
                    style={{ color: GRADE_INFO[grades[i]].colour }}
                    title={GRADE_INFO[grades[i]].many}
                  >
                    {GRADE_INFO[grades[i]].sign}
                  </span>
                )}
              </button>
            ),
          )}
        </li>
      ))}
    </ol>
  )
}

export function MoveNav({ sans, at, onGo }: Pick<Props, 'sans' | 'at' | 'onGo'>) {
  const end = sans.length
  const items = [
    { label: 'First position', Icon: ChevronFirst, to: 0, off: at === 0 },
    { label: 'Previous move', Icon: ChevronLeft, to: at - 1, off: at === 0 },
    { label: 'Next move', Icon: ChevronRight, to: at + 1, off: at === end },
    { label: 'Latest position', Icon: ChevronLast, to: end, off: at === end },
  ]
  return (
    <div className="grid grid-cols-4 gap-1">
      {items.map(({ label, Icon, to, off }) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          disabled={off}
          onClick={() => onGo(to)}
          className="grid min-h-11 place-items-center rounded-xl bg-raised hover:bg-line disabled:opacity-40"
        >
          <Icon size={22} />
        </button>
      ))}
    </div>
  )
}

/** Left and right step through the moves, up and down jump to either end. */
export function useMoveKeys(at: number, end: number, onGo: (at: number) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || t.closest?.('input, textarea, select, dialog')) return
      const to = { ArrowLeft: at - 1, ArrowRight: at + 1, ArrowUp: 0, ArrowDown: end }[e.key]
      if (to === undefined) return
      e.preventDefault()
      if (to >= 0 && to <= end) onGo(to)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [at, end, onGo])
}
