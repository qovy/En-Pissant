import { ArrowUpDown, Flag, Handshake, Pause, Play, Share2, SquarePlus, Undo2 } from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'
import { Board } from '../board/Board'
import { showRating, useCareer, whyNot } from '../career/career'
import { ResultCard } from '../career/ResultCard'
import type { Game } from '../core/game'
import { capturedBy, materialBalance } from '../core/material'
import { exportPgn, importPgn, resultText } from '../core/pgn'
import { boardMap } from '../core/rules'
import { describe } from '../core/timeControl'
import { colorName, other, type Color } from '../core/types'
import { readPrefs, writePrefs } from '../pages/newGamePrefs'
import { openReplay } from '../pages/replayState'
import { go } from '../router'
import { useSettings } from '../storage/settings'
import { Button, Dialog, PanelHead } from '../ui/ui'
import { CoachPanel } from './CoachPanel'
import { ExportDialog } from './ExportDialog'
import { Layout } from './Layout'
import { MoveList, MoveNav, useMoveKeys } from './MoveList'
import { useWide } from '../ui/useWide'
import { BotCard } from './BotCard'
import { PlayerBar } from './PlayerBar'
import { useSession } from './session'

const BOTH: Color[] = ['w', 'b']

function Action(props: { label: string; Icon: ComponentType<{ size?: number }>; onClick: () => void; disabled?: boolean; keys?: string }) {
  const { label, Icon, onClick, disabled, keys } = props
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-keyshortcuts={keys}
      className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-semibold text-muted hover:bg-raised hover:text-ink disabled:opacity-40"
    >
      <Icon size={23} />
      {label}
    </button>
  )
}

export function GameScreen({ game }: { game: Game }) {
  const s = useSession()
  const settings = useSettings()
  const { config, plies, result, offer, paused } = game.state
  const you = s.you
  const [view, setView] = useState<number | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [dialog, setDialog] = useState<'resign' | 'export' | 'new' | null>(null)
  const [notice, setNotice] = useState(s.notice)

  const [speech, setSpeech] = useState(s.speech)
  useEffect(() => {
    setSpeech(s.speech)
    if (!s.speech) return
    // Long enough to read twice.
    const t = setTimeout(() => setSpeech(null), 2500 + s.speech.text.length * 60)
    return () => clearTimeout(t)
  }, [s.speech])

  // Follow the game again as soon as something happens.
  const [seen, setSeen] = useState(plies.length)
  if (seen !== plies.length) {
    setSeen(plies.length)
    setView(null)
  }

  useEffect(() => {
    setNotice(s.notice)
    if (!s.notice) return
    const t = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(t)
  }, [s.notice])

  // Turn the board for the next player, but let the move land first.
  const autoFlip = settings.autoFlip && !you && !result
  const [facing, setFacing] = useState<Color>(you ?? (autoFlip ? game.turn : 'w'))
  const turn = game.turn
  useEffect(() => {
    if (!autoFlip) return
    const t = setTimeout(() => setFacing(turn), 450)
    return () => clearTimeout(t)
  }, [turn, autoFlip])
  const base = you ?? (autoFlip ? facing : settings.autoFlip ? facing : 'w')
  const orientation = flipped ? other(base) : base

  const at = view ?? plies.length
  const live = at === plies.length
  const ply = plies[at - 1]
  const fen = ply?.fen ?? config.startFen
  const goTo = (n: number) => setView(n === plies.length ? null : n)
  useMoveKeys(at, plies.length, goTo)

  const board = boardMap(fen)
  const balance = materialBalance(board)
  const played = plies.slice(0, at)
  const playable = live && !result && !paused && !offer
  const status = s.computer?.status
  const { coach } = s
  const career = useCareer()
  const held = live ? coach?.pending : null
  const guide = !live || !coach ? null : held?.reply ? { arrow: held.reply, tone: 'alt' as const } : coach.hint ? { ...coach.hint, tone: 'third' as const } : null

  const wide = useWide()
  /** Somebody who may say something, other than the coach, who has a panel for that. */
  const talks = !!you && !!s.bot && !coach && settings.botChat && s.bot.chattiness > 0

  // F turns the board, U takes back a move. Neither gets in the way of typing or of an open dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return
      const t = e.target as HTMLElement | null
      if (t?.closest?.('input, textarea, select, [contenteditable="true"], dialog, [role="dialog"]')) return
      if (document.querySelector('dialog[open], [role="dialog"]')) return
      const key = e.key.toLowerCase()
      if (key === 'f') {
        setFlipped((f) => !f)
        e.preventDefault()
      } else if (key === 'u' && playable && (you ? s.takebackCount > 0 : plies.length > 0)) {
        s.takeback()
        e.preventDefault()
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [playable, you, s, plies.length])

  const bar = (side: Color) => (
    <PlayerBar
      key={side}
      side={side}
      name={side === you ? career.name || config.players[side].name : config.players[side].name}
      me={side === you ? { face: career.face, rating: whyNot(game.state) ? null : showRating(career.rating) } : undefined}
      captured={capturedBy(played, side)}
      lead={side === 'w' ? balance : -balance}
      active={!result && turn === side}
      bot={you && side !== you ? (s.bot ?? undefined) : undefined}
      speech={side !== you && settings.botChat && !wide ? speech?.text : undefined}
      tall={talks && side !== you}
      status={config.players[side].kind === 'computer' && status === 'thinking' ? 'thinking…' : undefined}
      game={game}
    />
  )

  const offerer = offer && !(you && offer.kind === 'draw') ? offer : null
  const outcome = result && resultText(result)
  const booked = you && career.last?.id === config.id ? career.last : null
  const review = () => {
    const text = exportPgn(game.state)
    openReplay(importPgn(text), text, you)
    go('review')
  }
  const pgn = dialog === 'export' ? exportPgn(game.state) : ''

  return (
    <Layout
      head={
        wide ? undefined : (
          <PanelHead back="Back to the start page" onBack={() => go('home')} title={result ? 'Game over' : describe(config.timeControl)}>
            {!result && (
              <button
                type="button"
                aria-label="Leave and set up a new game"
                className="-mr-2 grid size-11 place-items-center rounded-xl text-muted hover:bg-raised hover:text-ink"
                onClick={() => (plies.length ? setDialog('new') : s.close())}
              >
                <SquarePlus size={23} />
              </button>
            )}
          </PanelHead>
        )
      }
      roomy={!!coach}
      tall={talks}
      board={
        <div className="relative">
          <Board
            // A new game must not inherit half-finished drags or drawings.
            key={config.id}
            fen={fen}
            orientation={orientation}
            lastMove={ply}
            controls={playable && !held ? (you ? [you] : BOTH) : undefined}
            onMove={(m) => s.move(m)}
            premoves={held ? [held.move] : live ? s.premoves : undefined}
            guide={guide}
            // With a coach every move is looked at first, so there is nothing to queue.
            onPremove={you && playable && !coach ? (m) => s.addPremove(m) : undefined}
            onClearPremoves={() => s.clearPremoves()}
          />
          {paused && live && (
            <div className="absolute inset-0 z-20 grid place-items-center rounded-md bg-ground/75">
              <div className="text-center">
                <p className="mb-3 font-display text-2xl font-semibold">Game paused</p>
                <Button look="gold" className="px-8 text-lg" onClick={() => game.resume()}>
                  <Play size={20} /> Resume
                </Button>
              </div>
            </div>
          )}
        </div>
      }
      top={bar(other(orientation))}
      bottom={bar(orientation)}
      panel={
        <>
          {wide && you && s.bot && !coach && (
            // What was said stays until something new is said: here it is in nobody's way.
            <BotCard bot={s.bot} speech={settings.botChat ? s.speech?.text : undefined} thinking={!result && turn !== you} />
          )}
          {coach && s.bot && <CoachPanel coach={coach} bot={s.bot} yourTurn={playable && turn === you} />}
          <div className="hidden items-baseline justify-between px-4 pt-3 wide:flex">
            <span className="font-display text-lg font-semibold">{describe(config.timeControl)}</span>
            <span className="text-sm text-muted">{result ? 'Finished' : `${colorName(turn)} to move`}</span>
          </div>
          <MoveList startFen={config.startFen} sans={plies.map((p) => p.san)} at={at} onGo={goTo} />
          {outcome && booked && (
            <ResultCard
              key={config.id}
              booked={booked}
              detail={outcome.detail}
              canReview={!!plies.length}
              onReview={review}
              onRematch={() => s.rematch()}
              onNew={() => s.close()}
              onPlay={(bot) => {
                writePrefs({ ...readPrefs(), opponent: 'bot', botId: bot.id })
                s.start({ opponent: bot, color: other(you!), names: { w: '', b: '' }, timeControl: config.timeControl })
              }}
            />
          )}
          {outcome && !booked && (
            // On phones this goes right under the board, where it is visible without scrolling.
            <div
              className="order-first m-2 rounded-2xl bg-main px-4 py-3 text-on-main wide:order-none wide:m-3 wide:mb-0 wide:py-4"
              data-testid="result"
            >
              <p className="flex flex-wrap items-baseline gap-x-2 wide:block">
                <span className="font-display text-2xl leading-none font-semibold wide:block wide:text-3xl">{outcome.title}</span>
                <span className="font-medium">{outcome.detail}</span>
              </p>
              <div className={`mt-2 grid gap-2 wide:mt-3 ${plies.length ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {!!plies.length && (
                  <Button className="bg-ground! px-1! text-gold! hover:bg-panel!" onClick={review}>
                    Review
                  </Button>
                )}
                <Button className="bg-ground! px-1! text-gold! hover:bg-panel!" onClick={() => s.rematch()}>
                  Rematch
                </Button>
                <Button className="bg-ground! px-1! text-gold! hover:bg-panel!" onClick={() => s.close()}>
                  New game
                </Button>
              </div>
            </div>
          )}
          <div className="mt-auto space-y-2 px-2 py-1 wide:mt-0 wide:p-3">
            <p role="status" className={notice || s.premoves.length ? 'flex items-center justify-between gap-2 rounded-xl bg-raised px-3 py-1.5 text-sm' : 'sr-only'}>
              {notice ? (
                notice.text
              ) : s.premoves.length ? (
                <>
                  {s.premoves.length === 1 ? '1 premove queued' : `${s.premoves.length} premoves queued`}
                  <button type="button" className="min-h-9 px-2 font-semibold text-gold" onClick={() => s.clearPremoves()}>
                    Clear
                  </button>
                </>
              ) : outcome ? (
                `${outcome.title}, ${outcome.detail}.`
              ) : (
                plies.at(-1) && `${colorName(plies.at(-1)!.color)} played ${plies.at(-1)!.san}`
              )}
            </p>
            {status === 'error' && (
              <div role="alert" className="flex items-center justify-between gap-2 rounded-xl bg-raised px-3 py-2 text-sm">
                The bot could not load its chess engine. Check your connection.
                <Button look="gold" onClick={() => s.computer?.retry()}>
                  Try again
                </Button>
              </div>
            )}
            <div className="hidden wide:block">
              <MoveNav sans={plies.map((p) => p.san)} at={at} onGo={goTo} />
            </div>
            <div className={`grid gap-1.5 ${result ? 'grid-cols-2' : 'grid-cols-6'}`}>
              <Action label="Flip" Icon={ArrowUpDown} keys="F" onClick={() => setFlipped((f) => !f)} />
              {!result && (
                <>
                  <Action
                    label="Undo"
                    Icon={Undo2}
                    keys={you ? 'U' : undefined}
                    disabled={paused || !!offer || (you ? !s.takebackCount : !plies.length)}
                    onClick={() => s.takeback()}
                  />
                  <Action label={offer && you ? 'Asking…' : 'Draw'} Icon={Handshake} disabled={paused || !!offer} onClick={() => s.offerDraw()} />
                  <Action
                    label="Resign"
                    Icon={Flag}
                    disabled={paused}
                    onClick={() => (settings.confirmResign ? setDialog('resign') : game.resign(you ?? turn))}
                  />
                  <Action
                    label={paused ? 'Resume' : 'Pause'}
                    Icon={paused ? Play : Pause}
                    disabled={!plies.length}
                    onClick={() => (paused ? game.resume() : game.pause())}
                  />
                </>
              )}
              <Action label="Share" Icon={Share2} onClick={() => setDialog('export')} />
            </div>
            {!result && wide && (
              <button
                type="button"
                className="min-h-11 w-full rounded-xl text-sm font-medium text-muted hover:text-ink"
                onClick={() => (plies.length ? setDialog('new') : s.close())}
              >
                Leave and set up a new game
              </button>
            )}
          </div>

          <p className="sr-only" aria-live="polite">
            {settings.botChat && speech && s.bot && `${s.bot.name} says: ${speech.text}`}
          </p>

          <Dialog
            open={!!offerer}
            title={offerer?.kind === 'draw' ? `${colorName(offerer.by)} offers a draw` : `${offerer ? colorName(offerer.by) : ''} wants to undo`}
            onClose={() => game.answerOffer(false)}
          >
            <p className="mb-4 text-muted">
              {offerer &&
                (offerer.kind === 'draw'
                  ? `Pass the device to ${colorName(other(offerer.by))}. Accepting ends the game with no winner.`
                  : `${colorName(other(offerer.by))}, is it OK to take back ${plies.at(-1)?.san}?`)}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => game.answerOffer(false)}>Decline</Button>
              <Button look="gold" onClick={() => game.answerOffer(true)}>
                Accept
              </Button>
            </div>
          </Dialog>

          <Dialog open={dialog === 'resign' && !result} title={you ? 'Resign this game?' : `${colorName(turn)} resigns?`} onClose={() => setDialog(null)}>
            <p className="mb-4 text-muted">{you ? s.bot!.name : colorName(other(turn))} will win the game.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setDialog(null)}>Keep playing</Button>
              <Button look="danger" onClick={() => (setDialog(null), game.resign(you ?? turn))}>
                Resign
              </Button>
            </div>
          </Dialog>

          <Dialog open={dialog === 'new'} title="Leave this game?" onClose={() => setDialog(null)}>
            <p className="mb-4 text-muted">It will not be saved. Use Share first if you want to keep it.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setDialog(null)}>Keep playing</Button>
              <Button look="danger" onClick={() => s.close()}>
                Leave game
              </Button>
            </div>
          </Dialog>

          <ExportDialog open={dialog === 'export'} onClose={() => setDialog(null)} pgn={pgn} fen={fen} fileName="en-pissant.pgn" />
        </>
      }
    />
  )
}
