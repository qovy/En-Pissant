import { FolderOpen } from 'lucide-react'
import { useState } from 'react'
import { importPgn, looksLikeFen, splitPgn, type ImportedGame } from '../core/pgn'
import { checkFen } from '../core/rules'
import { session } from '../game/session'
import { go } from '../router'
import { Button, Dialog, field } from '../ui/ui'
import { openReplay } from './replayState'
import { startPosition } from './startPosition'

const MAX_FILE = 5_000_000
const MAX_LISTED = 200

export function Import() {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [games, setGames] = useState<string[]>([])
  const [position, setPosition] = useState<string | null>(null)

  const openGame = (pgn: string) => {
    try {
      const game: ImportedGame = importPgn(pgn)
      openReplay(game, pgn)
      go('replay')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This game could not be read.')
    }
  }

  const play = (fen: string) => {
    startPosition.set(fen)
    session.close()
    go('play')
  }

  const read = (raw: string) => {
    setError(null)
    setGames([])
    if (!raw.trim()) return setError('Paste a PGN or FEN first, or choose a file.')
    if (looksLikeFen(raw)) {
      const check = checkFen(raw)
      if (!check.ok) return setError(check.error)
      if (session.game && !session.game.over && session.game.state.plies.length) return setPosition(check.fen)
      return play(check.fen)
    }
    const found = splitPgn(raw)
    if (found.length > 1) setGames(found)
    else openGame(raw)
  }

  const tag = (pgn: string, name: string) => new RegExp(`\\[\\s*${name}\\s+"([^"]*)"`).exec(pgn)?.[1] || '?'

  return (
    <main className="mx-auto w-full max-w-2xl p-4">
      <h1 className="font-display text-3xl font-semibold">Import a game or position</h1>
      <p className="mt-1 mb-4 text-muted">
        Paste a game (PGN) to replay it, or a position (FEN) to play on from it. Other chess sites and apps can export both.
      </p>
      <textarea
        aria-label="PGN or FEN"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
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
          <h2 className="mb-2 font-display text-xl font-semibold">{games.length} games found. Pick one:</h2>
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

      <Dialog open={!!position} title="Leave your current game?" onClose={() => setPosition(null)}>
        <p className="mb-4 text-muted">You have a game in progress. Playing from this position will replace it.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setPosition(null)}>Keep my game</Button>
          <Button look="danger" onClick={() => play(position!)}>
            Replace it
          </Button>
        </div>
      </Dialog>
    </main>
  )
}
