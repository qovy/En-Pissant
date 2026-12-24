import { Chess } from 'chess.js'
import { ArrowUpDown, Play, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Board } from '../board/Board'
import type { ImportedGame } from '../core/pgn'
import { capturedBy, materialBalance } from '../core/material'
import { boardMap, resultOnBoard } from '../core/rules'
import { other, type Color } from '../core/types'
import { ExportDialog } from '../game/ExportDialog'
import { Layout } from '../game/Layout'
import { MoveList, MoveNav, useMoveKeys } from '../game/MoveList'
import { PlayerBar } from '../game/PlayerBar'
import { session } from '../game/session'
import { go } from '../router'
import { Button, Dialog } from '../ui/ui'
import { getReplay } from './replayState'
import { startPosition } from './startPosition'

export function Replay() {
  const replay = getReplay()
  if (!replay)
    return (
      <main className="mx-auto max-w-md p-6 text-center">
        <h1 className="font-display text-2xl font-semibold">No game open</h1>
        <p className="my-3 text-muted">Import a game to replay it here.</p>
        <Button look="gold" onClick={() => go('import')}>
          Import a game
        </Button>
      </main>
    )
  return <Viewer key={replay.pgn} game={replay.game} pgn={replay.pgn} />
}

function Viewer({ game, pgn }: { game: ImportedGame; pgn: string }) {
  const [at, setAt] = useState(0)
  const [orientation, setOrientation] = useState<Color>('w')
  const [dialog, setDialog] = useState<'export' | 'replace' | null>(null)
  const moves = useMemo(() => {
    const chess = new Chess(game.startFen)
    return game.moves.map((m) => chess.move(m))
  }, [game])
  const sans = moves.map((m) => m.san)
  useMoveKeys(at, moves.length, setAt)

  const last = moves[at - 1]
  const fen = last?.after ?? game.startFen
  const over = useMemo(() => resultOnBoard(new Chess(fen)) !== null, [fen])
  const balance = materialBalance(boardMap(fen))

  const playFromHere = () => {
    startPosition.set(fen)
    session.close()
    go('play')
  }

  const bar = (side: Color) => (
    <PlayerBar
      side={side}
      name={side === 'w' ? game.white : game.black}
      captured={capturedBy(moves.slice(0, at), side)}
      lead={side === 'w' ? balance : -balance}
      active={fen.split(' ')[1] === side}
    />
  )

  return (
    <Layout
      board={<Board fen={fen} orientation={orientation} lastMove={last} />}
      top={bar(other(orientation))}
      bottom={bar(orientation)}
      panel={
        <>
          <div className="px-4 pt-3 pb-1">
            <h1 className="font-display text-xl leading-tight font-semibold">
              {game.white} vs {game.black}
            </h1>
            <p className="text-sm text-muted">
              {[game.headers.Event, game.headers.Date].filter((v) => v && !/^[?.]+$/.test(v)).join(', ')}
              {game.result !== '*' && ` Result ${game.result}`}
            </p>
          </div>
          <MoveList startFen={game.startFen} sans={sans} at={at} onGo={setAt} />
          <div className="space-y-2 p-2 wide:p-3">
            <MoveNav sans={sans} at={at} onGo={setAt} />
            <Button
              look="gold"
              className="w-full"
              disabled={over}
              onClick={() =>
                session.game && !session.game.over && session.game.state.plies.length ? setDialog('replace') : playFromHere()
              }
            >
              <Play size={18} /> {over ? 'The game is over here' : 'Play on from here'}
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setOrientation(other)}>
                <ArrowUpDown size={18} /> Flip
              </Button>
              <Button onClick={() => setDialog('export')}>
                <Share2 size={18} /> Share
              </Button>
            </div>
          </div>
          <ExportDialog open={dialog === 'export'} onClose={() => setDialog(null)} pgn={pgn} fen={fen} fileName="game.pgn" />
          <Dialog open={dialog === 'replace'} title="Leave your current game?" onClose={() => setDialog(null)}>
            <p className="mb-4 text-muted">You have a game in progress. Playing from this position will replace it.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setDialog(null)}>Keep my game</Button>
              <Button look="danger" onClick={playFromHere}>
                Replace it
              </Button>
            </div>
          </Dialog>
        </>
      }
    />
  )
}
