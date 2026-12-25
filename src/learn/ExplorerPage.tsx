import { ArrowLeft, ArrowRight, ArrowUpDown, GraduationCap, Play, RotateCcw, RotateCw } from 'lucide-react'
import { Chess } from 'chess.js'
import { useEffect, useMemo, useState } from 'react'
import { Board } from '../board/Board'
import { DEFAULT_POSITION } from '../core/rules'
import { colorName, other, type MoveInput, type Square } from '../core/types'
import { Layout } from '../game/Layout'
import { startPosition } from '../pages/startPosition'
import { evalText } from '../review/comment'
import { EvalBar } from '../review/EvalBar'
import { useLiveEngine } from '../review/live'
import { nameOpenings, type OpeningName } from '../review/openingNames'
import { go } from '../router'
import { playSound } from '../sound/sound'
import { useLeaveGame } from '../game/LeaveGame'
import { Button, Dialog, field, PanelHead } from '../ui/ui'
import { lineText } from './CoursesPage'
import { loadStatistics, type Statistics } from './explorer'
import { explorerAt } from './explorerState'
import { getLearnt, updateLearnt } from './progress'

const percent = (n: number, all: number) => Math.round((n / all) * 100)

export function ExplorerPage() {
  const [{ moves, side }, setState] = useState(() => explorerAt.get())
  /** Moves taken back, so they can be stepped into again. */
  const [ahead, setAhead] = useState<string[]>([])
  const [stats, setStats] = useState<Statistics | null | 'failed'>(null)
  const [round, setRound] = useState(0)
  const [names, setNames] = useState<{ key: string; list: (OpeningName | null)[] }>({ key: '', list: [] })
  const [hover, setHover] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const change = (next: typeof moves, facing = side, later: string[] = []) => {
    const s = { moves: next, side: facing }
    explorerAt.set(s)
    setState(s)
    setAhead(later)
    setHover(null)
  }

  const { fens, track } = useMemo(() => {
    const chess = new Chess()
    const track = moves.map((san) => chess.move(san))
    return { track, fens: [DEFAULT_POSITION, ...track.map((m) => m.after)] }
  }, [moves])
  const fen = fens.at(-1)!
  const legal = useMemo(() => new Chess(fen).moves({ verbose: true }), [fen])
  const last = track.at(-1) ?? null
  const turn = fen.split(' ')[1] as 'w' | 'b'

  useEffect(() => {
    let off = false
    setStats(null)
    loadStatistics().then(
      (s) => !off && setStats(s),
      () => !off && setStats('failed'),
    )
    return () => {
      off = true
    }
  }, [round])
  const key = moves.join(' ')
  useEffect(() => {
    let off = false
    nameOpenings(fens).then((list) => !off && setNames({ key, list }), () => {})
    return () => {
      off = true
    }
    // `fens` follows from `key`.
  }, [key])
  const opening = [...(names.key === key ? names.list : names.list.slice(0, fens.length))].reverse().find(Boolean)

  const live = useLiveEngine(legal.length ? { startFen: DEFAULT_POSITION, moves: track.map((m) => m.lan), fen } : null, 1)
  const top = live.result?.lines[0]
  const white = top ? (turn === 'w' ? top.score : -top.score) : null
  const best = top && legal.find((m) => m.lan === top.move)

  const table = stats && stats !== 'failed' ? stats.at(fen) : []
  const games = table.reduce((s, m) => s + m.games, 0)
  const hovered = hover && legal.find((m) => m.san === hover)

  const play = (san: string) => {
    const m = legal.find((x) => x.san === san)!
    playSound(m.captured ? 'capture' : 'move')
    // Following the moves you took back keeps the rest of them.
    change([...moves, san], side, ahead[0] === san ? ahead.slice(1) : [])
  }
  const onMove = (m: MoveInput) => play(legal.find((x) => x.from === m.from && x.to === m.to && x.promotion === m.promotion)!.san)
  const back = () => moves.length && change(moves.slice(0, -1), side, [moves.at(-1)!, ...ahead])
  const forward = () => ahead.length && change([...moves, ahead[0]], side, ahead.slice(1))

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (saving || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return
      if (e.key === 'ArrowLeft') back()
      else if (e.key === 'ArrowRight') forward()
      else if (e.key === 'f') change(moves, other(side), ahead)
      else return
      e.preventDefault()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  })

  const [leave, leaveDialog] = useLeaveGame('Playing from this position will replace it.')
  const icon = 'grid min-h-11 place-items-center rounded-xl bg-raised hover:bg-line disabled:opacity-45'

  return (
    <>
      <Layout
        head={<PanelHead back="Back to Learn" onBack={() => go('learn')} title="Opening explorer" />}
        roomy
        board={
          <div className="flex flex-col gap-1 wide:flex-row">
            <EvalBar white={white} orientation={side} />
            <div className="min-w-0 flex-1">
              <Board
                fen={fen}
                orientation={side}
                lastMove={last}
                controls={['w', 'b']}
                onMove={onMove}
                askPromotion
                arrowsBelow={hovered ? [{ from: hovered.from as Square, to: hovered.to as Square, colour: 'main' }] : undefined}
              />
            </div>
          </div>
        }
        panel={
          <div className="flex flex-col gap-3 p-3 wide:p-4" data-testid="explorer">
            <div>
              <p className="min-h-6 leading-tight font-semibold" data-testid="opening">
                {opening ? opening.name : moves.length ? 'No name of its own' : 'The starting position'}
              </p>
              <p className="min-h-5 text-sm text-muted">{moves.length ? lineText(moves) : 'Play any move for either side.'}</p>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <button type="button" className={icon} aria-label="Back to the start" disabled={!moves.length} onClick={() => change([], side, [...moves, ...ahead])}>
                <RotateCcw size={20} />
              </button>
              <button type="button" className={icon} aria-label="Back one move" disabled={!moves.length} onClick={back}>
                <ArrowLeft size={22} />
              </button>
              <button type="button" className={icon} aria-label="Forward one move" disabled={!ahead.length} onClick={forward}>
                <ArrowRight size={22} />
              </button>
              <button type="button" className={icon} aria-label="Turn the board" onClick={() => change(moves, other(side), ahead)}>
                <ArrowUpDown size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button disabled={!moves.length} onClick={() => setSaving(true)}>
                <GraduationCap size={18} /> Practise this
              </Button>
              <Button disabled={!legal.length} onClick={() => leave(() => (startPosition.set(fen), go('play')))}>
                <Play size={18} /> Play from here
              </Button>
            </div>
            {stats === 'failed' ? (
              <div className="space-y-2">
                <p role="alert">The statistics could not be loaded. Check your connection.</p>
                <Button onClick={() => setRound(round + 1)}>
                  <RotateCw size={18} /> Try again
                </Button>
              </div>
            ) : (
              <section aria-label="Moves played here">
                <div className="mb-1 grid grid-cols-[3.5rem_4.25rem_1fr] gap-2 px-2 text-sm text-muted" aria-hidden="true">
                  <span>Move</span>
                  <span className="text-right">Games</span>
                  <span>White, draw, Black</span>
                </div>
                <ul className="space-y-1" data-testid="played">
                  {table.slice(0, 12).map((m) => (
                    <li key={m.san}>
                      <button
                        type="button"
                        onClick={() => play(m.san)}
                        onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(m.san)}
                        onPointerLeave={() => setHover(null)}
                        onFocus={() => setHover(m.san)}
                        onBlur={() => setHover(null)}
                        aria-label={`${m.san}, ${m.games} games: White won ${percent(m.won, m.games)}%, drawn ${percent(m.drawn, m.games)}%, Black won ${percent(m.lost, m.games)}%`}
                        className="grid min-h-11 w-full grid-cols-[3.5rem_4.25rem_1fr] items-center gap-2 rounded-lg px-2 text-left hover:bg-raised"
                      >
                        <b>{m.san}</b>
                        <span className="text-right text-sm text-muted tabular-nums">{m.games.toLocaleString('en')}</span>
                        <Share {...m} />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 px-2 text-sm text-muted" data-testid="total">
                  {stats === null
                    ? 'Opening the book…'
                    : games
                      ? `${games.toLocaleString('en')} games reached this position.`
                      : legal.length
                        ? 'Too few games came this far. The engine still has an opinion.'
                        : 'The game is over here.'}
                </p>
              </section>
            )}
            <p className="px-2 text-sm">
              {live.broken ? (
                <button type="button" onClick={live.retry} className="min-h-11 text-gold underline">
                  The engine stopped. Start it again
                </button>
              ) : best && white !== null ? (
                <>
                  Stockfish likes <b>{best.san}</b> <span className="text-muted">({evalText(white)})</span>
                </>
              ) : (
                <span className="text-muted">{legal.length ? 'Stockfish is thinking…' : ''}</span>
              )}
            </p>
            <p className="px-2 text-xs leading-relaxed text-muted">
              {stats && stats !== 'failed' ? `From ${stats.games.toLocaleString('en')} rated games` : 'From rated games'} on Lichess in December 2013, players rated 1600 and up on average, no bullet.
            </p>
          </div>
        }
      />
      {leaveDialog}
      <SaveLine open={saving} moves={moves} suggestion={opening?.name ?? ''} side={side} onClose={() => setSaving(false)} />
    </>
  )
}

/** Results as three parts of one bar. The words are in the button's label. */
function Share({ won, drawn, lost, games }: { won: number; drawn: number; lost: number; games: number }) {
  const part = (n: number, look: string) =>
    !!n && (
      <span style={{ flexGrow: n }} className={`flex min-w-0 basis-0 items-center justify-center overflow-hidden ${look}`}>
        {n / games > 0.17 && `${percent(n, games)}%`}
      </span>
    )
  return (
    <span className="flex h-6 gap-px overflow-hidden rounded-md text-xs font-semibold tabular-nums">
      {part(won, 'bg-[#fff6e0] text-[#2a1c0a]')}
      {part(drawn, 'bg-[#94876a] text-[#17130b]')}
      {part(lost, 'bg-[#4b4334] text-[#f8f0da]')}
    </span>
  )
}

function SaveLine(props: { open: boolean; moves: string[]; suggestion: string; side: 'w' | 'b'; onClose: () => void }) {
  const { open, moves, suggestion, side, onClose } = props
  const [title, setTitle] = useState('')
  const [shown, setShown] = useState(open)
  if (shown !== open) {
    setShown(open)
    if (open) setTitle(suggestion)
  }
  // The last move of a line should be yours.
  const mine = moves.slice(0, moves.length % 2 === (side === 'w' ? 1 : 0) ? undefined : -1)
  const save = () => {
    const text = mine.join(' ')
    const old = getLearnt().own.find((o) => o.side === side && o.moves.join(' ') === text)
    const id = old?.id ?? `own-${Date.now().toString(36)}`
    if (!old) updateLearnt((p) => ({ ...p, own: [{ id, title: title.trim() || 'My line', side, moves: mine }, ...p.own] }))
    go('learn', `line-${id}`)
  }
  return (
    <Dialog open={open} title="Learn this line" onClose={onClose}>
      {mine.length ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
          className="space-y-3"
        >
          <p className="text-muted">
            You play {colorName(side)}: {lineText(mine)}
          </p>
          <label className="block">
            <span className="mb-1 block font-medium">Name</span>
            <input className={field} value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="My line" />
          </label>
          <Button type="submit" look="gold" className="w-full">
            Save and practise
          </Button>
        </form>
      ) : (
        <p>There is no move of yours in this line yet. Play one more, or turn the board to learn it for the other side.</p>
      )}
    </Dialog>
  )
}
