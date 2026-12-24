import { useRef, useState } from 'react'
import { winChance } from '../coach/analyst'
import { evalText } from './comment'
import { GRADE_INFO, type Grade } from './grade'

interface Props {
  /** Engine score for White after each number of moves, null where not known yet. */
  scores: (number | null)[]
  grades: (Grade | null)[]
  /** Labels such as "14. Nxe5", one per move. */
  labels: string[]
  at: number
  onGo: (at: number) => void
}

const MARKED: Grade[] = ['brilliant', 'mistake', 'blunder']

/** White's winning chances through the game. The move list holds the same facts as text. */
export function EvalGraph({ scores, grades, labels, at, onGo }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const n = Math.max(1, scores.length - 1)
  const y = (s: number) => 100 - winChance(s)

  // Unfinished stretches stay empty, so nothing on the graph is guessed.
  const runs: [number, number][][] = []
  scores.forEach((s, i) => {
    if (s === null) return
    if (i > 0 && scores[i - 1] !== null && runs.length) runs.at(-1)!.push([i, y(s)])
    else runs.push([[i, y(s)]])
  })
  const line = (r: [number, number][]) => r.map(([a, b]) => `${a} ${b.toFixed(2)}`).join(' L')

  const pointAt = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    return Math.min(n, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * n)))
  }
  const shown = hover ?? at
  const score = scores[shown]
  const place = (shown / n) * 100

  return (
    <div className="px-1">
      <div
        ref={box}
        data-testid="graph"
        role="img"
        aria-label="Graph of White's winning chances over the game. Every value is also in the move list."
        className="relative h-20 cursor-crosshair touch-pan-y rounded-lg bg-[#3a3225] short:h-14"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setHover(pointAt(e))
          onGo(pointAt(e))
        }}
        onPointerMove={(e) => {
          setHover(pointAt(e))
          if (e.buttons & 1) onGo(pointAt(e))
        }}
        onPointerUp={(e) => e.pointerType !== 'mouse' && setHover(null)}
        onPointerCancel={() => setHover(null)}
        onPointerLeave={() => setHover(null)}
      >
        <svg viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" className="absolute inset-0 size-full rounded-lg" aria-hidden="true">
          {runs.map((r, i) => (
            <g key={i}>
              <path d={`M${r[0][0]} 100 L${line(r)} L${r.at(-1)![0]} 100 Z`} fill="#e9dcbc" />
              <path d={`M${line(r)}`} fill="none" stroke="#fff6e0" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </g>
          ))}
          <line x1="0" x2={n} y1="50" y2="50" stroke="#8d7c58" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-gold ring-1 ring-ground/60" style={{ left: `${(at / n) * 100}%` }} />
        {hover !== null && hover !== at && (
          <div className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-ground" style={{ left: `${place}%` }} />
        )}
        {grades.map((g, i) => {
          const s = scores[i + 1]
          if (!g || s === null || !MARKED.includes(g)) return null
          return (
            <span
              key={i}
              data-mark-grade={g}
              className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-ground"
              style={{ left: `${((i + 1) / n) * 100}%`, top: `${Math.min(94, Math.max(6, y(s)))}%`, background: GRADE_INFO[g].colour }}
            />
          )
        })}
        {hover !== null && score !== null && score !== undefined && (
          <div
            className="pointer-events-none absolute bottom-full z-10 mb-1 rounded-lg bg-ink px-2 py-1 text-sm font-semibold whitespace-nowrap text-ground"
            style={place > 50 ? { right: `${100 - place}%` } : { left: `${place}%` }}
          >
            {evalText(score)} <span className="font-normal">{hover ? labels[hover - 1] : 'Start'}</span>
          </div>
        )}
      </div>
    </div>
  )
}
