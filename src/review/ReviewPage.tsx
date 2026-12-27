import { Chess } from 'chess.js'
import { ArrowUpDown, MoveUpRight, Play, RotateCcw, Share2, Undo2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Arrow } from '../board/Arrows'
import { Board } from '../board/Board'
import { botNamed } from '../bots/custom'
import { playUci } from '../coach/exchange'
import { capturedBy, materialBalance } from '../core/material'
import type { ImportedGame } from '../core/pgn'
import { boardMap } from '../core/rules'
import { colorName, other, type Color, type MoveInput, type Square } from '../core/types'
import { Engine } from '../engine/engine'
import { workerPort } from '../engine/port'
import { ExportDialog } from '../game/ExportDialog'
import { Layout } from '../game/Layout'
import { useLeaveGame } from '../game/LeaveGame'
import { MoveList, MoveNav, useMoveKeys } from '../game/MoveList'
import { PlayerBar } from '../game/PlayerBar'
import { getReplay } from '../pages/replayState'
import { startPosition } from '../pages/startPosition'
import { keepDigest } from '../report/checker'
import { go } from '../router'
import { getGames } from '../storage/games'
import { setSetting, useSettings } from '../storage/settings'
import { useWide } from '../ui/useWide'
import { Button, PanelHead } from '../ui/ui'
import { comment, numbered } from './comment'
import { EngineLines } from './EngineLines'
import { EvalBar } from './EvalBar'
import { EvalGraph } from './EvalGraph'
import { GRADE_INFO } from './grade'
import { useLiveEngine } from './live'
import { RetryMistakes } from './RetryMistakes'
import { Tablebase } from './Tablebase'
import { finished, Review, settle } from './review'
import { Sign, Summary } from './Summary'

export function ReviewPage() {
  const replay = getReplay()
  if (!replay?.game.moves.length)
    return (
      <main className="mx-auto max-w-md p-6 text-center">
        <h1 className="font-display text-2xl font-semibold">No game to review</h1>
        <p className="my-3 text-muted">Finish a game, or open one you have saved.</p>
        <Button look="gold" onClick={() => go('import')}>
          Open a game
        </Button>
      </main>
    )
  return <Screen key={replay.pgn} {...replay} />
}

/** Reviews the game for as long as this screen is open. */
function useReview(game: ImportedGame): [Review | null, () => void] {
  const [review, setReview] = useState<Review | null>(null)
  const [round, setRound] = useState(0)
  const [, redraw] = useState(0)
  useEffect(() => {
    const r = new Review(game, () => new Engine(workerPort()))
    const stop = r.subscribe(() => redraw((n) => n + 1))
    setReview(r)
    return () => {
      stop()
      r.dispose()
    }
  }, [game, round])
  return [review, () => setRound((n) => n + 1)]
}

const square = (uci: string) => ({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square })

function Screen({ game, pgn, you }: { game: ImportedGame; pgn: string; you: Color | null }) {
  const [review, again] = useReview(game)
  const settings = useSettings()
  const wide = useWide()
  const lineCount = Math.min(5, Math.max(1, Math.round(settings.reviewLines)))
  const [at, setAt] = useState(0)
  /** Moves tried out from here that were not in the game. */
  const [aside, setAside] = useState<string[]>([])
  const [tab, setTab] = useState<'report' | 'moves'>('report')
  const [orientation, setOrientation] = useState<Color>(you ?? 'w')
  const [sharing, setSharing] = useState(false)
  const [retrying, setRetrying] = useState<Color | null>(null)
  const [leave, leaveDialog] = useLeaveGame('Playing from this position will replace it.')

  const moves = useMemo(() => {
    const chess = new Chess(game.startFen)
    return game.moves.map((m) => chess.move(m))
  }, [game])
  const sans = useMemo(() => moves.map((m) => m.san), [moves])
  const labels = useMemo(() => moves.map((m) => numbered(m.before, m.san)), [moves])
  const goTo = useCallback((n: number) => {
    setAt(n)
    setAside([])
    setTab('moves')
  }, [])

  const mainFen = moves[at - 1]?.after ?? moves[0].before
  const tried = useMemo(() => {
    const chess = new Chess(mainFen)
    return aside.map((m) => playUci(chess, m))
  }, [mainFen, aside])
  const off = aside.length > 0
  // Arrow keys walk back out of the moves you tried before they walk through the game.
  useMoveKeys(off ? at + aside.length : at, off ? at + aside.length : moves.length, (n) =>
    off && n > 0 && n < at + aside.length ? setAside(aside.slice(0, Math.max(0, n - at))) : goTo(n),
  )

  const last = tried.at(-1) ?? moves[at - 1]
  const fen = last?.after ?? mainFen
  const white = fen.split(' ')[1] === 'w'
  const over = useMemo(() => {
    const chess = new Chess(game.startFen)
    for (const m of [...moves.slice(0, at), ...tried]) chess.move(m)
    return finished(chess)
  }, [game, moves, at, tried])

  // A review of one of your own games also counts for your report.
  const ready = review?.status === 'done'
  useEffect(() => {
    const own = ready && you && getGames().find((g) => g.pgn === pgn)
    // The opening's name belongs to it, and may take a moment longer.
    if (own) void review!.named.then(() => keepDigest(own, review!))
  }, [ready, review, you, pgn])

  const working = !review || review.status === 'working'
  // The review comes first. Only a move you try yourself is worth another engine meanwhile.
  const live = useLiveEngine(
    over || retrying || (working && !off) ? null : { startFen: game.startFen, moves: [...moves.slice(0, at).map((m) => m.lan), ...aside], fen },
    lineCount,
  )
  const known = off ? null : (review?.evals[at] ?? null)
  const deep = live.result && (!known || live.result.depth >= 14) ? live.result : null
  const seen = deep ? { score: deep.lines[0].score, lines: deep.lines } : known
  // The review looked at the game's next move from up close, so its word on that one counts here too.
  const shown = off || !deep || !moves[at] ? seen : settle([seen, review?.evals[at + 1] ?? null], [moves[at].lan]).evals[0]
  const lines = (shown?.lines ?? []).slice(0, lineCount)
  const score = over ? over.score : (shown?.score ?? null)
  const forWhite = (s: number, whiteToMove: boolean) => (whiteToMove ? s : -s)

  const graded = off || !at ? null : review?.graded[at - 1]
  const before = review?.evals[at - 1]
  const after = review?.evals[at]
  const said = useMemo(() => {
    if (!graded || !before || !after) return null
    const prev = moves[at - 2]
    return comment({
      fen: moves[at - 1].before, uci: moves[at - 1].lan, before, after, graded,
      taken: prev?.captured ? { square: prev.to, type: prev.captured } : null,
    })
  }, [graded, before, after, moves, at])

  if (review && retrying)
    return (
      <RetryMistakes
        cases={review.mistakes(retrying).map((i) => ({
          startFen: game.startFen, moves: review.ucis.slice(0, i), fen: review.fens[i], uci: review.ucis[i], before: review.evals[i]!, loss: review.graded[i]!.loss, side: retrying,
        }))}
        ask={live.ask}
        onClose={() => setRetrying(null)}
      />
    )

  const tryMove = (m: MoveInput) => {
    const uci = m.from + m.to + (m.promotion ?? '')
    if (!off && moves[at]?.lan === uci) return goTo(at + 1)
    setTab('moves')
    setAside([...aside, uci])
  }
  const grades = review?.graded.map((g) => g?.grade ?? null) ?? []
  const scores = review?.evals.map((e, i) => e && forWhite(e.score, review.sideOf(i) === 'w')) ?? moves.map(() => null)
  const opening = review?.openingAt(at || moves.length)
  const balance = materialBalance(boardMap(fen))
  const arrows: Arrow[] = lines.slice(1).map((l) => ({ ...square(l.move), colour: 'faint' }))
  const showArrows = settings.reviewArrows && !over && lines.length > 0

  const bar = (side: Color) => (
    <PlayerBar
      side={side}
      name={side === 'w' ? game.white : game.black}
      captured={capturedBy([...moves.slice(0, at), ...tried], side)}
      lead={side === 'w' ? balance : -balance}
      active={!over && white === (side === 'w')}
      bot={botNamed(side === 'w' ? game.white : game.black)}
    />
  )
  const sides: Color[] = you ? [you] : ['w', 'b']

  return (
    <Layout
      head={wide ? undefined : <PanelHead back="Back to Games" onBack={() => go('import')} title="Review" />}
      roomy
      board={
        <div className="wide:flex wide:gap-1.5">
          <EvalBar white={score === null ? null : forWhite(score, white)} orientation={orientation} />
          <div className="min-w-0 flex-1 max-wide:mt-1">
            <Board
              fen={fen}
              orientation={orientation}
              lastMove={last}
              controls={over ? undefined : ['w', 'b']}
              onMove={tryMove}
              guide={showArrows ? { arrow: square(lines[0].move), tone: 'main' } : null}
              arrowsBelow={showArrows ? arrows : undefined}
              badge={graded ? { square: moves[at - 1].to, ...GRADE_INFO[graded.grade] } : null}
            />
          </div>
        </div>
      }
      top={bar(other(orientation))}
      bottom={bar(orientation)}
      panel={
        <div className="flex min-h-0 flex-col gap-2 p-2 wide:flex-1 wide:p-3">
          <h2 className="sr-only">
            Review of {game.white} against {game.black}
          </h2>
          <div role="tablist" aria-label="Review" className="-order-2 grid shrink-0 grid-cols-2 gap-1 rounded-lg bg-raised p-1">
            {(['report', 'moves'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className="min-h-10 rounded-lg font-semibold aria-selected:bg-gold aria-selected:text-ground"
              >
                {t === 'report' ? 'Report' : 'Move by move'}
              </button>
            ))}
          </div>

          {review?.status === 'working' && (
            <div className="shrink-0">
              <p className="mb-1 flex justify-between text-sm text-muted">
                <span>Stockfish is going through the game…</span>
                <span className="tabular-nums">{Math.round(review.progress * 100)}%</span>
              </p>
              <div
                role="progressbar"
                aria-label="Review progress"
                aria-valuenow={Math.round(review.progress * 100)}
                className="h-2 overflow-hidden rounded-full bg-raised"
              >
                <div className="h-full rounded-full bg-gold" style={{ width: `${review.progress * 100}%` }} />
              </div>
            </div>
          )}
          {(review?.status === 'error' || live.broken) && (
            <div role="alert" className="flex shrink-0 items-center justify-between gap-2 rounded-lg bg-raised px-3 py-2 text-sm">
              The chess engine stopped working. Check your connection.
              <Button look="gold" onClick={() => (live.retry(), review?.status === 'error' && again())}>
                Try again
              </Button>
            </div>
          )}

          {tab === 'moves' && (
            <section aria-label="About this move" aria-live="polite" data-testid="comment" className="min-h-24 shrink-0 rounded-lg border-l-4 border-gold bg-panel p-3 leading-snug wide:bg-raised">
              {off ? (
                <>
                  <p className="font-semibold">
                    Trying out {numbered(tried[0].before, tried[0].san)} {tried.slice(1).map((m) => m.san).join(' ')}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Button className="wide:bg-line" onClick={() => setAside(aside.slice(0, -1))}>
                      <Undo2 size={18} /> Undo
                    </Button>
                    <Button look="gold" onClick={() => setAside([])}>
                      Back to the game
                    </Button>
                  </div>
                </>
              ) : !at ? (
                <p className="text-muted">Step through the moves with the arrows, or move a piece to try out your own idea.</p>
              ) : !said || !graded ? (
                <p className="text-muted">{review?.status === 'error' ? 'This move was not checked.' : 'Looking at this move…'}</p>
              ) : (
                <>
                  <p className="flex items-center gap-2 font-semibold">
                    <Sign grade={graded.grade} /> {said.title}
                  </p>
                  {said.text && <p className="mt-1 text-[0.95rem]">{said.text}</p>}
                  {said.better && (
                    <button
                      type="button"
                      className="-mb-2 min-h-11 font-semibold text-gold"
                      onClick={() => {
                        setAt(at - 1)
                        setAside([before!.lines[0].move])
                      }}
                    >
                      Show {said.better} on the board
                    </button>
                  )}
                </>
              )}
            </section>
          )}

          {tab === 'moves' && (
            <div className="shrink-0 max-wide:-order-1 wide:order-last short:-order-1">
              <MoveNav sans={sans} at={at} onGo={goTo} />
            </div>
          )}
          <div className="shrink-0">
            <EvalGraph scores={scores} grades={grades} labels={labels} at={at} onGo={goTo} />
            <p className="mt-1 truncate px-1 text-sm text-muted" data-testid="opening">
              {opening ? `${opening.eco} ${opening.name}` : 'No named opening'}
            </p>
          </div>

          {tab === 'moves' ? (
            <>
              <MoveList startFen={moves[0].before} sans={sans} at={at} onGo={goTo} grades={grades} />
              <div className="shrink-0">
                <Tablebase fen={fen} onPlay={over ? undefined : (uci) => setAside([...aside, uci])} />
              </div>
              {over ? null : (
                <div className="shrink-0">
                  <EngineLines
                    fen={fen}
                    lines={lines}
                    depth={deep?.depth ?? null}
                    count={lineCount}
                    onCount={(n) => setSetting('reviewLines', n)}
                    onPlay={(m) => setAside([...aside, ...m])}
                  />
                </div>
              )}
            </>
          ) : (
            review && (
              <>
                {review.status === 'done' &&
                  sides.map((s) => {
                    const n = review.mistakes(s).length
                    return n ? (
                      <Button key={s} look="gold" className="shrink-0" onClick={() => setRetrying(s)}>
                        <RotateCcw size={18} /> {you ? `Retry your ${n === 1 ? 'mistake' : `${n} mistakes`}` : `Retry ${colorName(s)}'s ${n === 1 ? 'mistake' : `${n} mistakes`}`}
                      </Button>
                    ) : (
                      <p key={s} className="shrink-0 px-1 text-sm text-muted">
                        {you ? 'You' : colorName(s)} made no mistakes or blunders.
                      </p>
                    )
                  })}
                <Summary review={review} names={{ w: game.white, b: game.black }} />
              </>
            )
          )}

          <div className="grid shrink-0 grid-cols-4 gap-1.5 text-xs wide:order-last">
            {[
              { label: 'Flip', Icon: ArrowUpDown, onClick: () => setOrientation(other) },
              { label: 'Arrows', Icon: MoveUpRight, onClick: () => setSetting('reviewArrows', !settings.reviewArrows), pressed: settings.reviewArrows },
              { label: 'Play here', Icon: Play, disabled: !!over, onClick: () => leave(() => (startPosition.set(fen), go('play'))) },
              { label: 'Share', Icon: Share2, onClick: () => setSharing(true) },
            ].map(({ label, Icon, pressed, ...rest }) => (
              <button
                key={label}
                type="button"
                aria-pressed={pressed}
                className="flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-lg bg-raised px-1 font-medium wide:min-h-10 wide:flex-row wide:gap-1 hover:bg-line disabled:opacity-40 aria-pressed:text-gold"
                {...rest}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </div>

          <ExportDialog open={sharing} onClose={() => setSharing(false)} pgn={pgn} fen={fen} fileName="game.pgn" />
          {leaveDialog}
        </div>
      }
    />
  )
}
