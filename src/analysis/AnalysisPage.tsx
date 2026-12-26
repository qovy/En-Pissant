import { Chess } from 'chess.js'
import { ArrowUpDown, Check, Eraser, Grid2x2Plus, Play, Share2, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { Arrow } from '../board/Arrows'
import { Board } from '../board/Board'
import { PIECE_NAME } from '../board/pieces'
import { playUci } from '../coach/exchange'
import { buildFen, canCastle, type Castling } from '../core/setup'
import { boardMap, checkFen, DEFAULT_POSITION } from '../core/rules'
import { colorName, other, type BoardMap, type BoardPiece, type Color, type MoveInput, type PieceSymbol, type Square } from '../core/types'
import { ExportDialog } from '../game/ExportDialog'
import { Layout } from '../game/Layout'
import { useLeaveGame } from '../game/LeaveGame'
import { MoveList, MoveNav, useMoveKeys } from '../game/MoveList'
import { useBoardLook, usePieces } from '../look/paint'
import { startPosition } from '../pages/startPosition'
import { EngineLines } from '../review/EngineLines'
import { EvalBar } from '../review/EvalBar'
import { Tablebase } from '../review/Tablebase'
import { useLiveEngine } from '../review/live'
import { nameOpenings } from '../review/openingNames'
import { finished } from '../review/review'
import { go, toTop } from '../router'
import { playSound } from '../sound/sound'
import { setSetting, useSettings } from '../storage/settings'
import { Button, Choices, field, PanelHead, Toggle } from '../ui/ui'
import { analysis, type Analysis } from './state'

const square = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square })

export function AnalysisPage() {
  const [state, setState] = useState(analysis.get)
  const [at, setAt] = useState(state.moves.length)
  const [setup, setSetup] = useState(false)
  const [sharing, setSharing] = useState(false)
  useLayoutEffect(toTop, [setup])
  const settings = useSettings()
  const count = Math.min(5, Math.max(1, Math.round(settings.reviewLines)))
  const [leave, leaveDialog] = useLeaveGame('Playing from this position will replace it.')

  const change = (s: Analysis, to: number) => {
    analysis.set(s)
    setState(s)
    setAt(to)
  }
  const { startFen, side } = state
  const { chess, track } = useMemo(() => {
    const chess = new Chess(startFen)
    const track = []
    try {
      for (const m of state.moves) track.push(playUci(chess, m))
    } catch {
      // Saved moves that do not fit are left out.
    }
    return { chess, track }
  }, [startFen, state.moves])
  const here = Math.min(at, track.length)
  const last = track[here - 1]
  const fen = last?.after ?? startFen
  const white = fen.split(' ')[1] === 'w'
  const over = useMemo(() => {
    const c = new Chess(startFen)
    for (const m of track.slice(0, here)) c.move(m)
    return finished(c)
  }, [startFen, track, here])
  useMoveKeys(here, setup ? 0 : track.length, setAt)

  const [opening, setOpening] = useState('')
  useEffect(() => {
    let off = false
    nameOpenings([startFen, ...track.slice(0, here).map((m) => m.after)]).then(
      (list) => !off && setOpening(list.findLast((n) => n)?.name ?? ''),
      () => {},
    )
    return () => {
      off = true
    }
  }, [startFen, track, here])

  const live = useLiveEngine(over || setup ? null : { startFen, moves: track.slice(0, here).map((m) => m.lan), fen }, count)
  const lines = live.result?.lines ?? []
  const score = over ? over.score : (lines[0]?.score ?? null)
  const play = (moves: string[]) => {
    const kept = track.slice(0, here).map((m) => m.lan)
    // Walking along the moves already there keeps the rest of them.
    const same = moves.every((m, i) => track[here + i]?.lan === m)
    change(same ? state : { ...state, moves: [...kept, ...moves] }, here + moves.length)
  }
  const onMove = (m: MoveInput) => {
    playSound(boardMap(fen)[m.to] ? 'capture' : 'move')
    play([m.from + m.to + (m.promotion ?? '')])
  }

  if (setup)
    return (
      <Setup
        fen={fen}
        side={side}
        onClose={() => setSetup(false)}
        onDone={(startFen, side) => {
          change({ startFen, moves: [], side }, 0)
          setSetup(false)
        }}
      />
    )

  const showArrows = settings.reviewArrows && !over && lines.length > 0
  const rest: Arrow[] = lines.slice(1).map((l) => ({ ...square(l.move), colour: 'faint' }))
  const pgn = () => {
    chess.setHeader('Event', 'Analysis')
    chess.setHeader('Site', 'En Pissant')
    return chess.pgn({ maxWidth: 80 })
  }
  return (
    <Layout
        head={<PanelHead back="Back to Games" onBack={() => go('import')} title="Analysis board" />}
      roomy
      board={
        <div className="wide:flex wide:gap-1.5">
          <EvalBar white={score === null ? null : white ? score : -score} orientation={side} />
          <div className="min-w-0 flex-1 max-wide:mt-1">
            <Board
              fen={fen}
              orientation={side}
              lastMove={last}
              controls={over ? undefined : ['w', 'b']}
              onMove={onMove}
              askPromotion
              guide={showArrows ? { arrow: square(lines[0].move), tone: 'main' } : null}
              arrowsBelow={showArrows ? rest : undefined}
            />
          </div>
        </div>
      }
      panel={
        <div className="flex min-h-0 flex-col gap-2 p-2 wide:flex-1 wide:p-3" data-testid="analysis">
          <p className="min-h-5 truncate px-1 text-sm text-muted" data-testid="opening">
            {over ? (over.score ? 'Checkmate.' : 'This is a draw.') : opening || 'Move either side.'}
          </p>
          <MoveNav sans={track.map((m) => m.san)} at={here} onGo={setAt} />
          <Tablebase fen={fen} onPlay={over ? undefined : (uci) => play([uci])} />
          {live.broken ? (
            <Button look="gold" onClick={live.retry}>
              The engine stopped. Start it again
            </Button>
          ) : (
            !over && <EngineLines fen={fen} lines={lines.slice(0, count)} depth={live.result?.depth ?? null} count={count} onCount={(n) => setSetting('reviewLines', n)} onPlay={play} />
          )}
          <MoveList startFen={startFen} sans={track.map((m) => m.san)} at={here} onGo={setAt} />
          <div className="grid shrink-0 grid-cols-2 gap-2">
            <Button look="gold" onClick={() => setSetup(true)}>
              <Grid2x2Plus size={18} /> Set up
            </Button>
            <Button disabled={!!over} onClick={() => leave(() => (startPosition.set(fen), go('play')))}>
              <Play size={18} /> Play here
            </Button>
            <Button onClick={() => change({ ...state, side: other(side) }, here)}>
              <ArrowUpDown size={18} /> Flip
            </Button>
            <Button onClick={() => setSharing(true)}>
              <Share2 size={18} /> Share
            </Button>
          </div>
          <Toggle label="Show arrows" checked={settings.reviewArrows} onChange={(v) => setSetting('reviewArrows', v)} />
          <ExportDialog open={sharing} onClose={() => setSharing(false)} pgn={sharing ? pgn() : ''} fen={fen} fileName="analysis.pgn" />
          {leaveDialog}
        </div>
      }
    />
  )
}

const EMPTY = '8/8/8/8/8/8/8/8'

/** Puts any position together by hand: choose a piece, then tap squares. */
function Setup(props: { fen: string; side: Color; onClose: () => void; onDone: (fen: string, side: Color) => void }) {
  const piece = usePieces()
  const { style: look } = useBoardLook()
  const [map, setMap] = useState<BoardMap>(() => boardMap(props.fen))
  const [turn, setTurn] = useState(props.fen.split(' ')[1] as Color)
  const [castling, setCastling] = useState<Castling>(() => {
    const r = props.fen.split(' ')[2]
    return { K: r.includes('K'), Q: r.includes('Q'), k: r.includes('k'), q: r.includes('q') }
  })
  const [side, setSide] = useState(props.side)
  const [hand, setHand] = useState<BoardPiece | null>({ color: 'w', type: 'q' })
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const fen = buildFen(map, turn, castling)
  const check = checkFen(fen)

  const load = (raw: string) => {
    const [, t, r = '-'] = raw.split(' ')
    setMap(boardMap(raw))
    setTurn(t === 'b' ? 'b' : 'w')
    setCastling({ K: r.includes('K'), Q: r.includes('Q'), k: r.includes('k'), q: r.includes('q') })
    setError(null)
  }
  const tap = (sq: Square) => {
    const had = map[sq]
    const next = { ...map }
    // The same piece again takes it away.
    if (!hand || (had?.color === hand.color && had.type === hand.type)) delete next[sq]
    else next[sq] = hand
    setMap(next)
    playSound(next[sq] ? 'move' : 'refuse')
  }
  const rights = ([['K', 'White castles short'], ['Q', 'White castles long'], ['k', 'Black castles short'], ['q', 'Black castles long']] as const).filter(([k]) => canCastle(map, k))
  return (
    <Layout
        head={<PanelHead back="Back without changes" onBack={props.onClose} title="Set up a position" />}
      board={<Board fen={fen} orientation={side} onTap={tap} />}
      panel={
        <div className="space-y-3 p-3 wide:p-4" data-testid="setup">
          <div role="group" aria-label="Piece to place" className="grid grid-cols-6 gap-1 rounded-xl p-1" style={{ background: `color-mix(in srgb, ${look.light} 55%, ${look.dark})` }}>
            {(['w', 'b'] as const).flatMap((c) =>
              (['k', 'q', 'r', 'b', 'n', 'p'] as PieceSymbol[]).map((t) => (
                <button
                  key={c + t}
                  type="button"
                  aria-label={`${colorName(c)} ${PIECE_NAME[t]}`}
                  aria-pressed={hand?.color === c && hand.type === t}
                  onClick={() => setHand({ color: c, type: t })}
                  className="rounded-lg aria-pressed:bg-[#fff6d8] aria-pressed:outline-3 aria-pressed:outline-[#1c1916]"
                >
                  <img src={piece(c, t)} alt="" className="mx-auto aspect-square w-full max-w-14 object-contain" />
                </button>
              )),
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Button aria-pressed={!hand} className="aria-pressed:bg-gold aria-pressed:text-ground" onClick={() => setHand(null)}>
              <Eraser size={18} /> Remove
            </Button>
            <Button onClick={() => load(`${EMPTY} w - - 0 1`)}>Empty</Button>
            <Button onClick={() => load(DEFAULT_POSITION)}>Start</Button>
          </div>
          <Choices label="Who moves next?" value={turn} onChange={setTurn} options={[{ value: 'w', label: 'White' }, { value: 'b', label: 'Black' }]} />
          <Choices label="Seen from" value={side} onChange={setSide} options={[{ value: 'w', label: 'White' }, { value: 'b', label: 'Black' }]} />
          {!!rights.length && (
            <div>
              {rights.map(([k, label]) => (
                <Toggle key={k} label={label} checked={castling[k]} onChange={(v) => setCastling({ ...castling, [k]: v })} />
              ))}
            </div>
          )}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const c = checkFen(text)
              if (c.ok) load(c.fen)
              else setError(c.error)
            }}
          >
            <input aria-label="Paste a FEN" placeholder="Paste a FEN" className={`${field} font-mono`} value={text} onChange={(e) => setText(e.target.value)} />
            <Button type="submit" disabled={!text.trim()}>
              Load
            </Button>
          </form>
          <p role="status" className="min-h-10 text-sm text-danger">
            {error ?? (check.ok ? '' : check.error)}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={props.onClose}>
              <X size={18} /> Cancel
            </Button>
            <Button look="gold" disabled={!check.ok} onClick={() => check.ok && props.onDone(check.fen, side)}>
              <Check size={18} /> Analyse
            </Button>
          </div>
        </div>
      }
    />
  )
}
