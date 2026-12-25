import { FolderOpen, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { importPgn, looksLikeFen, splitPgn, type ImportedGame } from '../core/pgn'
import { checkFen } from '../core/rules'
import type { Color } from '../core/types'
import { useLeaveGame } from '../game/LeaveGame'
import { go } from '../router'
import { dropGame, useGames, type SavedGame } from '../storage/games'
import { useDigests } from '../report/digest'
import { dueMistakes, outcomeOf, ownMistakes } from '../report/stats'
import { Art } from '../ui/Art'
import { Outcome } from '../ui/Outcome'
import { Button, Card, field } from '../ui/ui'
import { AddGames } from './AddGames'
import { openReplay } from './replayState'
import { startPosition } from './startPosition'

const RESULT = { won: 'Won', lost: 'Lost', draw: 'Draw' }

const outcome = ({ result, you }: SavedGame) =>
  result === '1/2-1/2' ? 'draw' : !you ? null : (result === '1-0') === (you === 'w') ? 'won' : 'lost'

const when = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

const MAX_FILE = 5_000_000
const MAX_LISTED = 200

export function Import() {
  const saved = useGames()
  const digests = useDigests()
  const slips = dueMistakes(ownMistakes(saved, digests), Date.now()).length
  const [listed, setListed] = useState(50)
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [games, setGames] = useState<string[]>([])
  const [leave, leaveDialog] = useLeaveGame('Playing from this position will replace it.')

  const openGame = (pgn: string, page: 'replay' | 'review' = 'replay', you: Color | null = null) => {
    try {
      const game: ImportedGame = importPgn(pgn)
      openReplay(game, pgn, you)
      go(page)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This game could not be read.')
    }
  }

  const play = (fen: string) =>
    leave(() => {
      startPosition.set(fen)
      go('play')
    })

  const read = (raw: string) => {
    setError(null)
    setGames([])
    if (!raw.trim()) return setError('Paste a PGN or FEN first, or choose a file.')
    if (looksLikeFen(raw)) {
      const check = checkFen(raw)
      if (!check.ok) return setError(check.error)
      return play(check.fen)
    }
    const found = splitPgn(raw)
    if (found.length > 1) setGames(found)
    else openGame(raw)
  }

  const tag = (pgn: string, name: string) => new RegExp(`\\[\\s*${name}\\s+"([^"]*)"`).exec(pgn)?.[1] || '?'

  return (
    <main className="mx-auto w-full max-w-2xl p-4">
      <h1 className="flex items-center gap-3 font-display text-3xl font-semibold">
        <Art name="games" className="size-9" /> Games
      </h1>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <Card art="report" title="Your report" onClick={() => go('report')}>
          What you do well, and what to work on
        </Card>
        <Card art="mistakes" title="Your mistakes" onClick={() => go('mistakes')}>
          {slips ? `${slips} ready to practise` : 'Practise the ones you made'}
        </Card>
        <Card art="analysis" title="Analysis board" onClick={() => go('analysis')}>
          Any position, with Stockfish
        </Card>
      </div>
      <section aria-label="Your games" className="mt-3 mb-8">
        {saved.length ? (
          <ul data-testid="your-games" className="max-h-96 space-y-1.5 overflow-y-auto">
            {saved.slice(0, listed).map((g) => {
              const o = outcome(g)
              return (
                <li key={g.id} className="flex rounded-xl bg-panel">
                  <button
                    type="button"
                    onClick={() => openGame(g.pgn, 'review', g.you)}
                    className="flex min-h-17 min-w-0 flex-1 items-center gap-4 rounded-xl px-3 py-2 text-left hover:bg-raised"
                  >
                    <Outcome name={g.you === 'w' ? g.black : g.you ? g.white : ''} how={outcomeOf(g)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {g.you ? `Against ${g.you === 'w' ? g.black : g.white}` : `${g.white} vs ${g.black}`}
                      </span>
                      <span className="block text-sm text-muted">
                        {o ? RESULT[o] : g.result === '1-0' ? 'White won' : 'Black won'}, {g.moves} {g.moves === 1 ? 'move' : 'moves'}, {when(g.endedAt)}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold text-gold">Review</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove the game ${g.white} vs ${g.black} from this list`}
                    onClick={() => dropGame(g.id)}
                    className="grid w-12 shrink-0 place-items-center rounded-xl text-muted hover:bg-raised hover:text-ink"
                  >
                    <Trash2 size={18} />
                  </button>
                </li>
              )
            })}
            {saved.length > listed && (
              <li>
                <Button className="w-full" onClick={() => setListed(listed + 100)}>
                  Show more of your {saved.length} games
                </Button>
              </li>
            )}
          </ul>
        ) : (
          <p className="text-muted">Games you finish are kept here on this device, ready to review.</p>
        )}
      </section>

      <h2 className="font-display text-2xl font-semibold">Import a game or position</h2>
      <p className="mt-1 mb-4 text-muted">
        Paste a game (PGN) to replay and review it, or a position (FEN) to play on from it. A file with many games, such as your history from chess.com or Lichess, can be added to your games in one go.
      </p>
      <textarea
        aria-label="PGN or FEN"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        spellCheck={false}
        autoCapitalize="off"
        placeholder={'1. e4 e5 2. Nf3 Nc6 3. Bb5 a6'}
        className={`${field} py-2 font-mono`}
      />
      {error && (
        <p role="alert" className="mt-2 font-medium text-danger">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button look="gold" className="flex-1" onClick={() => read(text)}>
          Open
        </Button>
        <label className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-raised px-4 font-semibold whitespace-nowrap hover:bg-line has-focus-visible:outline-3 has-focus-visible:outline-gold-lit">
          <FolderOpen size={18} /> Choose a file
          <input
            type="file"
            accept=".pgn,.fen,.txt,text/plain,application/x-chess-pgn"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              if (file.size > MAX_FILE) return setError('That file is too big. The limit is 5 MB.')
              const content = await file.text()
              setText(content)
              read(content)
            }}
          />
        </label>
      </div>

      {games.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 font-display text-xl font-semibold">{games.length.toLocaleString('en')} games found</h2>
          <AddGames key={games.length + games[0]} pgns={games} />
          <h3 className="mt-5 mb-2 font-semibold">Or open just one:</h3>
          <ul className="space-y-1.5">
            {games.slice(0, MAX_LISTED).map((g, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => openGame(g)}
                  className="flex min-h-13 w-full items-center justify-between gap-3 rounded-xl bg-panel px-4 py-2 text-left hover:bg-raised"
                >
                  <span className="min-w-0 truncate font-medium">
                    {tag(g, 'White')} vs {tag(g, 'Black')}
                  </span>
                  <span className="shrink-0 text-sm text-muted">{tag(g, 'Result')}</span>
                </button>
              </li>
            ))}
          </ul>
          {games.length > MAX_LISTED && <p className="mt-2 text-sm text-muted">Showing the first {MAX_LISTED}.</p>}
        </section>
      )}

      {leaveDialog}
    </main>
  )
}
