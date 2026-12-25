import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { applyPremoves, castlingAfter, premoveDests } from '../core/premove'
import { boardMap, isPromotion, kingInCheck, legalDests } from '../core/rules'
import { fileOf, rankOf, toSquare, type Color, type MoveInput, type PromotionPiece, type Square } from '../core/types'
import { useSettings } from '../storage/settings'
import { Arrows, type Arrow, type ArrowColour } from './Arrows'
import { PIECE_NAME, pieceUrl } from './pieces'
import { PromotionPicker } from './PromotionPicker'
import { trackPieces } from './track'

const NONE: MoveInput[] = []

export interface BoardProps {
  fen: string
  orientation: Color
  lastMove?: { from: Square; to: Square } | null
  /** Sides this person may move. Leave empty for a board that is only for looking at. */
  controls?: Color[]
  onMove?: (m: MoveInput) => void
  premoves?: MoveInput[]
  /** Leave out to turn premoves off. */
  onPremove?: (m: MoveInput) => void
  onClearPremoves?: () => void
  /** Pointers from the coach, kept apart from what the person draws. */
  guide?: { piece?: Square; arrow?: { from: Square; to: Square }; tone: ArrowColour } | null
  /** Fainter arrows for the engine's other ideas. */
  arrowsBelow?: Arrow[]
  /** A small sign in the corner of a square. */
  badge?: { square: Square; sign: string; colour: string } | null
  /** Puzzles may need a knight, so there the "always a queen" setting does not apply. */
  askPromotion?: boolean
  /** Makes every square answer to a tap, for exercises about squares instead of moves. */
  onTap?: (sq: Square) => void
  /** Things to collect in the first lessons. */
  drops?: Square[]
  /** Squares pointed out by a lesson. */
  spots?: Partial<Record<Square, ArrowColour>>
  /** Overrules the setting for the letters and numbers. */
  hideCoords?: boolean
}

interface Drag {
  from: Square
  pointer: number
  x: number
  y: number
  moved: boolean
  /** The piece was already selected, so a plain tap should put it down again. */
  wasSelected: boolean
  touch: boolean
}

/** Holds the board's place while there is no position to show. */
export function EmptyBoard() {
  const { safeColours } = useSettings()
  return (
    <div className="ep-board" data-safe={safeColours || undefined}>
      <div className="ep-squares" />
    </div>
  )
}

export function Board(props: BoardProps) {
  const { fen, orientation, lastMove, controls = [], onMove, premoves = NONE, onPremove, onClearPremoves, guide, arrowsBelow, badge, onTap, drops, spots } = props
  const settings = useSettings()
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const drawing = useRef<{ from: Square; colour: ArrowColour; pointer: number } | null>(null)
  const [selected, setSelected] = useState<Square | null>(null)
  const [dragging, setDragging] = useState<Square | null>(null)
  const [hover, setHover] = useState<Square | null>(null)
  const [promo, setPromo] = useState<MoveInput | null>(null)
  const [cursor, setCursor] = useState<Square | null>(null)
  const [arrows, setArrows] = useState<Arrow[]>([])
  const [marks, setMarks] = useState<Partial<Record<Square, ArrowColour>>>({})

  const turn = fen.split(' ')[1] as Color
  const real = useMemo(() => boardMap(fen), [fen])
  const board = useMemo(() => (premoves.length ? applyPremoves(real, premoves) : real), [real, premoves])
  const dests = useMemo(() => legalDests(fen), [fen])
  const check = useMemo(() => kingInCheck(fen), [fen])

  // Keep each piece's identity across positions, so it slides instead of jumping.
  const [tracked, setTracked] = useState(() => ({ board, list: trackPieces([], board) }))
  let pieces = tracked.list
  if (tracked.board !== board) {
    pieces = trackPieces(tracked.list, board)
    setTracked({ board, list: pieces })
  }

  // Drawings and half-made choices belong to one position only.
  const [drawnOn, setDrawnOn] = useState(fen)
  if (drawnOn !== fen) {
    setDrawnOn(fen)
    setArrows([])
    setMarks({})
    setPromo(null)
  }

  const canPremove = !!onPremove && !controls.includes(turn)
  const mayPick = (sq: Square) => {
    const p = board[sq]
    return !!p && controls.includes(p.color) && (p.color === turn ? !canPremove : canPremove)
  }
  const targets = (from: Square): Square[] => {
    const p = board[from]
    if (!p || !mayPick(from)) return []
    if (p.color === turn) return dests.get(from) ?? []
    return premoveDests(board, from, castlingAfter(fen, p.color, premoves))
  }
  const picked = selected && mayPick(selected) ? selected : null
  const shown = picked && settings.showLegal ? targets(picked) : []

  const tryMove = (from: Square, to: Square): boolean => {
    if (!targets(from).includes(to)) return false
    setSelected(null)
    const input: MoveInput = { from, to }
    const promoting = isPromotion(board, input)
    if (board[from]!.color !== turn) onPremove!(promoting ? { ...input, promotion: 'q' } : input)
    else if (promoting && (!settings.autoQueen || props.askPromotion)) setPromo(input)
    else onMove?.(promoting ? { ...input, promotion: 'q' } : input)
    return true
  }

  const squareAt = (e: { clientX: number; clientY: number }): Square | null => {
    const r = root.current!.getBoundingClientRect()
    const x = Math.floor(((e.clientX - r.left) / r.width) * 8)
    const y = Math.floor(((e.clientY - r.top) / r.height) * 8)
    return orientation === 'w' ? toSquare(x, 7 - y) : toSquare(7 - x, y)
  }
  const pieceEl = (sq: Square) => root.current?.querySelector<HTMLElement>(`[data-piece="${sq}"]`)

  const endDrag = () => {
    const d = drag.current
    drag.current = null
    if (d) {
      const el = pieceEl(d.from)
      if (el) el.style.translate = ''
    }
    setDragging(null)
    setHover(null)
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (promo) return
    const sq = squareAt(e)
    if (!sq) return
    setCursor(null)
    // Ctrl+click is how a one-button Mac mouse right-clicks.
    if (e.button === 2 || (e.button === 0 && e.ctrlKey)) {
      endDrag()
      setSelected(null)
      root.current!.setPointerCapture(e.pointerId)
      drawing.current = { from: sq, colour: e.shiftKey ? 'alt' : e.altKey ? 'third' : 'main', pointer: e.pointerId }
      return
    }
    // One finger at a time: a second touch must not hijack the piece in hand.
    if (e.button !== 0 || drag.current) return
    if (onTap) {
      e.preventDefault()
      return onTap(sq)
    }
    e.preventDefault()
    if (document.activeElement instanceof HTMLElement && document.activeElement !== root.current)
      document.activeElement.blur()
    if (arrows.length) setArrows([])
    if (Object.keys(marks).length) setMarks({})

    if (mayPick(sq)) {
      root.current!.setPointerCapture(e.pointerId)
      drag.current = {
        from: sq,
        pointer: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        moved: false,
        wasSelected: picked === sq,
        touch: e.pointerType !== 'mouse',
      }
      setSelected(sq)
      return
    }
    if (picked && tryMove(picked, sq)) return
    if (!picked && premoves.length) onClearPremoves?.()
    setSelected(null)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    const el = pieceEl(d.from)
    if (!el) return
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < (d.touch ? 8 : 4)) return
      d.moved = true
      setDragging(d.from)
    }
    // Written straight to the element: going through React for every pixel would feel slow on phones.
    const r = root.current!.getBoundingClientRect()
    const size = r.width / 8
    const col = orientation === 'w' ? fileOf(d.from) : 7 - fileOf(d.from)
    const row = orientation === 'w' ? 7 - rankOf(d.from) : rankOf(d.from)
    const x = Math.min(Math.max(e.clientX, r.left), r.right) - r.left - (col + 0.5) * size
    const y = Math.min(Math.max(e.clientY, r.top), r.bottom) - r.top - (row + 0.5) * size
    // Lift the piece above a fingertip so it stays visible.
    el.style.translate = `${x}px ${y - (d.touch ? size * 0.45 : 0)}px`
    setHover(squareAt(e))
  }

  const onPointerUp = (e: React.PointerEvent) => {
    const pen = drawing.current
    if (pen?.pointer === e.pointerId) {
      drawing.current = null
      const to = squareAt(e)
      if (!to) return
      if (to === pen.from) {
        if (premoves.length) return onClearPremoves?.()
        setMarks((m) => {
          const next = { ...m }
          if (next[to] === pen.colour) delete next[to]
          else next[to] = pen.colour
          return next
        })
      } else
        setArrows((list) => {
          const others = list.filter((a) => a.from !== pen.from || a.to !== to)
          const same = list.some((a) => a.from === pen.from && a.to === to && a.colour === pen.colour)
          return same ? others : [...others, { from: pen.from, to, colour: pen.colour }]
        })
      return
    }
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    const to = squareAt(e)
    endDrag()
    if (!d.moved) {
      if (d.wasSelected) setSelected(null)
    } else if (to && to !== d.from) {
      if (!tryMove(d.from, to)) setSelected(null)
    }
  }

  const onPointerCancel = (e: React.PointerEvent) => {
    if (drag.current?.pointer === e.pointerId) endDrag()
    if (drawing.current?.pointer === e.pointerId) drawing.current = null
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!(controls.length || onTap) || promo) return
    const flip = orientation === 'w' ? 1 : -1
    const step: Record<string, [number, number]> = {
      ArrowLeft: [-flip, 0],
      ArrowRight: [flip, 0],
      ArrowUp: [0, flip],
      ArrowDown: [0, -flip],
    }
    const at = cursor ?? (orientation === 'w' ? 'e2' : 'e7')
    if (step[e.key]) {
      const [df, dr] = step[e.key]
      setCursor(cursor ? (toSquare(fileOf(at) + df, rankOf(at) + dr) ?? at) : at)
    } else if (e.key === 'Enter' || e.key === ' ') {
      setCursor(at)
      if (onTap) onTap(at)
      else if (picked && tryMove(picked, at)) {
        /* moved */
      } else setSelected(mayPick(at) && picked !== at ? at : null)
    } else if (e.key === 'Escape') {
      if (picked) setSelected(null)
      else onClearPremoves?.()
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  // Turning the board round should be instant, not 32 pieces gliding across each other.
  const facing = useRef(orientation)
  useLayoutEffect(() => {
    if (facing.current === orientation) return
    facing.current = orientation
    const el = root.current!
    el.dataset.still = ''
    const id = requestAnimationFrame(() => requestAnimationFrame(() => delete el.dataset.still))
    return () => {
      cancelAnimationFrame(id)
      delete el.dataset.still
    }
  }, [orientation])

  const place = useCallback(
    (sq: Square) => {
      const [x, y] = orientation === 'w' ? [fileOf(sq), 7 - rankOf(sq)] : [7 - fileOf(sq), rankOf(sq)]
      return { transform: `translate(${x * 100}%, ${y * 100}%)` }
    },
    [orientation],
  )

  const say = (sq: Square) => {
    const p = board[sq]
    const what = p ? `${p.color === 'w' ? 'white' : 'black'} ${PIECE_NAME[p.type]}` : 'empty'
    return `${sq}, ${what}${picked === sq ? ', picked up' : picked && targets(picked).includes(sq) ? ', can move here' : ''}`
  }

  const premoveSquares = new Set(premoves.flatMap((m) => [m.from, m.to]))
  const ring = (sq: Square) =>
    !!board[sq] || (picked && board[picked]?.type === 'p' && fileOf(picked) !== fileOf(sq) && !canPremove)
  const files = orientation === 'w' ? 'abcdefgh' : 'hgfedcba'
  const ranks = orientation === 'w' ? '87654321' : '12345678'

  return (
    <div
      ref={root}
      className="ep-board"
      data-testid="board"
      data-fen={fen}
      data-hint={guide?.arrow ? guide.arrow.from + guide.arrow.to : undefined}
      data-orientation={orientation}
      data-safe={settings.safeColours || undefined}
      data-motion={settings.reduceMotion ? 'off' : undefined}
      data-playable={controls.length > 0 || !!onTap || undefined}
      role="group"
      aria-label={onTap ? 'Chess board. Use the arrow keys to look around and Enter to choose a square.' : controls.length ? 'Chess board. Use the arrow keys to look around and Enter to pick up or place a piece.' : 'Chess board'}
      tabIndex={controls.length || onTap ? 0 : -1}
      onKeyDown={onKeyDown}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setCursor(null)}
      // Clicking must not focus the board, or the arrow keys would stop browsing the move list.
      onMouseDown={(e) => !promo && e.preventDefault()}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="ep-squares" />
      {lastMove && !premoves.length && (
        <>
          <div className="ep-sq ep-last" data-last={lastMove.from} style={place(lastMove.from)} />
          <div className="ep-sq ep-last" data-last={lastMove.to} style={place(lastMove.to)} />
        </>
      )}
      {[...premoveSquares].map((sq) => (
        <div key={sq} className="ep-sq ep-pre" data-premove={sq} style={place(sq)} />
      ))}
      {(Object.entries(spots ?? {}) as [Square, ArrowColour][]).map(([sq, c]) => (
        <div key={`spot-${sq}`} className={`ep-sq ep-mark-${c}`} data-spot={sq} style={place(sq)} />
      ))}
      {(Object.entries(marks) as [Square, ArrowColour][]).map(([sq, c]) => (
        <div key={sq} className={`ep-sq ep-mark-${c}`} data-mark={sq} style={place(sq)} />
      ))}
      {guide?.piece && <div className={`ep-sq ep-mark-${guide.tone}`} data-guide={guide.piece} style={place(guide.piece)} />}
      {picked && <div className="ep-sq ep-picked" style={place(picked)} />}
      {check && !premoves.length && <div className="ep-sq ep-check" data-check={check} style={place(check)} />}
      {hover && dragging && <div className="ep-sq ep-hover" style={place(hover)} />}

      {(props.hideCoords === undefined ? settings.coordinates : !props.hideCoords) && (
        <div className="ep-coords" aria-hidden="true">
          {[...ranks].map((r, i) => (
            <span key={r} data-dark={i % 2 === 1 || undefined} style={{ top: `${i * 12.5}%`, left: 0 }}>
              {r}
            </span>
          ))}
          {[...files].map((f, i) => (
            <span key={f} className="ep-file" data-dark={i % 2 === 0 || undefined} style={{ left: `${i * 12.5}%`, bottom: 0 }}>
              {f}
            </span>
          ))}
        </div>
      )}

      {pieces.map((p) => {
        // While a promotion is being chosen the pawn waits on its new square.
        const at = promo?.from === p.square ? promo.to : p.square
        const covered = promo?.to === p.square
        return (
          <div
            key={p.id}
            className="ep-piece"
            data-piece={p.square}
            data-type={p.color + p.type}
            data-drag={dragging === p.square || undefined}
            style={{ ...place(at), visibility: covered ? 'hidden' : undefined }}
          >
            <img src={pieceUrl(p.color, p.type)} alt="" draggable={false} />
          </div>
        )
      })}

      {shown.map((sq) => (
        <div
          key={sq}
          className={`ep-sq ${ring(sq) ? 'ep-ring' : 'ep-dot'}`}
          data-dest={sq}
          data-pre={canPremove || undefined}
          style={place(sq)}
        />
      ))}
      {cursor && <div className="ep-sq ep-cursor" data-cursor={cursor} style={place(cursor)} />}
      {drops?.map((sq) => (
        <div key={sq} className="ep-sq ep-drop" data-drop={sq} style={place(sq)} />
      ))}
      {badge && (
        <div className="ep-sq ep-badge" data-badge={badge.square} style={place(badge.square)}>
          <span style={{ background: badge.colour }}>{badge.sign}</span>
        </div>
      )}
      {!!arrowsBelow?.length && <Arrows arrows={arrowsBelow} orientation={orientation} />}
      {guide?.arrow && <Arrows arrows={[{ ...guide.arrow, colour: guide.tone }]} orientation={orientation} />}
      {arrows.length > 0 && <Arrows arrows={arrows} orientation={orientation} />}

      {promo && (
        <PromotionPicker
          square={promo.to}
          color={turn}
          orientation={orientation}
          onCancel={() => setPromo(null)}
          onPick={(promotion: PromotionPiece) => {
            setPromo(null)
            onMove?.({ ...promo, promotion })
          }}
        />
      )}
      <span className="sr-only" aria-live="polite">
        {cursor && say(cursor)}
      </span>
    </div>
  )
}
