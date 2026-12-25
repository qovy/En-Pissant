import { RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Board } from '../board/Board'
import { DEFAULT_POSITION } from '../core/rules'
import { FILES, type Color, type Square } from '../core/types'
import { Layout } from '../game/Layout'
import { go } from '../router'
import { playSound } from '../sound/sound'
import { Button, Choices, PanelHead, Toggle } from '../ui/ui'
import { nextSquare, recordKey, SECONDS, type Exercise, type View } from './coordinates'
import { getLearnt, updateLearnt, useLearnt } from './progress'

const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1'
const name = (s: Square) => s.toUpperCase()

export function CoordinatesPage() {
  const learnt = useLearnt()
  const [exercise, setExercise] = useState<Exercise>('find')
  const [view, setView] = useState<View>('w')
  const [timed, setTimed] = useState(true)
  const [labels, setLabels] = useState(false)
  const [pieces, setPieces] = useState(true)

  const [asked, setAsked] = useState<Square[]>([])
  const [side, setSide] = useState<Color>('w')
  const [score, setScore] = useState(0)
  const [missed, setMissed] = useState<Square[]>([])
  const [bad, setBad] = useState<Square | null>(null)
  const [file, setFile] = useState<string | null>(null)
  const [ends, setEnds] = useState<number | null>(null)
  const [left, setLeft] = useState(SECONDS)
  const [phase, setPhase] = useState<'setup' | 'on' | 'over'>('setup')
  const [record, setRecord] = useState(false)
  const again = useRef<HTMLButtonElement>(null)
  const on = phase === 'on'
  const now = asked.at(-1)!
  const best = learnt.coords[recordKey(exercise, view)] ?? 0

  const ask = (before: Square[]) => {
    setAsked([...before, nextSquare(before, Math.random)])
    setFile(null)
    setBad(null)
    if (view === 'both') setSide(Math.random() < 0.5 ? 'w' : 'b')
  }
  const begin = () => {
    setScore(0)
    setMissed([])
    setRecord(false)
    setSide(view === 'b' ? 'b' : 'w')
    ask([])
    setPhase('on')
    setLeft(SECONDS)
    setEnds(timed ? Date.now() + SECONDS * 1000 : null)
  }

  const finish = useCallback(() => {
    setPhase('over')
    playSound('end')
    const key = recordKey(exercise, view)
    // Scores with the letters showing, or without the clock, are only for practice.
    if (!ends || labels || score <= (getLearnt().coords[key] ?? 0)) return
    setRecord(true)
    updateLearnt((p) => ({ ...p, coords: { ...p.coords, [key]: score } }))
  }, [ends, exercise, view, score, labels])

  useEffect(() => {
    if (!on || !ends) return
    const t = setInterval(() => {
      const s = Math.max(0, (ends - Date.now()) / 1000)
      setLeft(s)
      if (!s) finish()
    }, 100)
    return () => clearInterval(t)
  }, [on, ends, finish])
  useEffect(() => {
    if (phase === 'over') again.current?.focus({ preventScroll: true })
  }, [phase])

  const answer = useCallback(
    (sq: Square) => {
      if (sq === now) {
        playSound('move')
        setScore((n) => n + 1)
        ask(asked)
        return
      }
      playSound('refuse')
      setBad(sq)
      setFile(null)
      setMissed((m) => (m.includes(now) ? m : [...m, now]))
    },
    // `ask` only uses what is listed here.
    [now, asked, view],
  )

  // On a keyboard: the letter, then the number.
  useEffect(() => {
    if (!on || exercise !== 'name') return
    const press = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k.length === 1 && FILES.includes(k)) setFile(k)
      else if (/^[1-8]$/.test(k) && file) answer(`${file}${k}` as Square)
      else return
      e.preventDefault()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [on, exercise, file, answer])

  const shownSide = on || phase === 'over' ? side : view === 'b' ? 'b' : 'w'
  const files = shownSide === 'w' ? [...FILES] : [...FILES].reverse()

  return (
    <Layout
        head={
          <PanelHead back="Back to Learn" onBack={() => go('learn')} title="Coordinates">
            {on && ends !== null && (
              <span className={`shrink-0 text-xl font-semibold tabular-nums ${left < 5 ? 'text-danger' : ''}`} aria-label={`${Math.ceil(left)} seconds left`}>
                {left.toFixed(left < 10 ? 1 : 0)}
              </span>
            )}
          </PanelHead>
        }
      roomy
      board={
        <Board
          fen={pieces ? DEFAULT_POSITION : EMPTY}
          orientation={shownSide}
          hideCoords={!labels}
          onTap={on && exercise === 'find' ? answer : undefined}
          spots={on && exercise === 'name' ? { [now]: 'main' } : phase === 'over' ? Object.fromEntries(missed.map((s) => [s, 'alt' as const])) : undefined}
          badge={on && bad ? { square: exercise === 'find' ? bad : now, sign: '✕', colour: '#e8435f' } : null}
        />
      }
      panel={
        <div className="flex flex-col gap-3 p-3 wide:p-4" data-testid="coordinates">

          {on ? (
            <>
              <div className="flex items-center justify-between gap-3" aria-live="polite">
                <p className={exercise === 'find' ? 'font-display text-5xl font-semibold text-gold' : 'text-lg font-semibold'} data-testid="ask" data-square={now}>
                  {exercise === 'find' ? name(now) : 'What is the marked square called?'}
                </p>
                <p className="text-right">
                  <span className="block text-3xl leading-none font-extrabold tabular-nums" data-testid="score">
                    {score}
                  </span>
                  <span className="text-sm text-muted">right</span>
                </p>
              </div>
              <p className="min-h-6 text-sm text-muted">{bad ? (exercise === 'find' ? `That was ${name(bad)}.` : `Not ${name(bad)}.`) : ''}</p>
              {exercise === 'name' && (
                <>
                  <Keys label="Letter" keys={files.map((f) => f.toUpperCase())} picked={file?.toUpperCase() ?? null} onPick={(k) => setFile(k.toLowerCase())} />
                  <Keys label="Number" keys={[...'12345678']} picked={null} disabled={!file} onPick={(k) => answer(`${file}${k}` as Square)} />
                </>
              )}
              <Button onClick={finish}>Stop</Button>
            </>
          ) : (
            <>
              {phase === 'over' && (
                <div className="rounded-xl bg-raised p-3 text-center" role="status">
                  <p className="text-4xl font-extrabold text-gold tabular-nums" data-testid="final">
                    {score}
                  </p>
                  <p className="font-semibold">{record ? 'A new best!' : `${score === 1 ? 'square' : 'squares'} right`}</p>
                  {!!missed.length && <p className="mt-1 text-sm text-muted">Worth another look: {missed.slice(0, 8).map(name).join(', ')}.</p>}
                </div>
              )}
              <Button ref={again} look="gold" className="min-h-14 text-lg" onClick={begin}>
                {phase === 'over' ? (
                  <>
                    <RotateCcw size={20} /> Again
                  </>
                ) : (
                  'Start'
                )}
              </Button>
              {!!best && !record && <p className="text-center text-sm text-muted">Your best in {SECONDS} seconds is {best}.</p>}
              <Choices
                label="Exercise"
                value={exercise}
                onChange={setExercise}
                options={[
                  { value: 'find', label: 'Find the square' },
                  { value: 'name', label: 'Name the square' },
                ]}
              />
              <Choices
                label="Seen from"
                value={view}
                onChange={setView}
                options={[
                  { value: 'w', label: 'White' },
                  { value: 'b', label: 'Black' },
                  { value: 'both', label: 'Both' },
                ]}
              />
              <div>
                <Toggle label={`${SECONDS} seconds on the clock`} hint="Without it, take all the time you like." checked={timed} onChange={setTimed} />
                <Toggle label="Show letters and numbers" hint="A help for the start. Does not count for your best." checked={labels} onChange={setLabels} />
                <Toggle label="Show pieces" checked={pieces} onChange={setPieces} />
              </div>
            </>
          )}
        </div>
      }
    />
  )
}

function Keys(props: { label: string; keys: string[]; picked: string | null; disabled?: boolean; onPick: (k: string) => void }) {
  return (
    <div role="group" aria-label={props.label} className="grid grid-cols-8 gap-1">
      {props.keys.map((k) => (
        <button
          key={k}
          type="button"
          disabled={props.disabled}
          aria-pressed={props.picked === k}
          onClick={() => props.onPick(k)}
          className="min-h-12 rounded-lg bg-raised text-lg font-semibold hover:bg-line disabled:opacity-45 aria-pressed:bg-gold aria-pressed:text-ground"
        >
          {k}
        </button>
      ))}
    </div>
  )
}
