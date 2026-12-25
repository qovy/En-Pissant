import { Search, Square } from 'lucide-react'
import { go } from '../router'
import { useGames } from '../storage/games'
import { Button } from '../ui/ui'
import { checker, unchecked, useChecker } from './checker'
import { useDigests } from './digest'

const SOME = 10

/** Has Stockfish look at the games it has not seen yet. */
export function CheckGames() {
  const games = useGames()
  useDigests()
  const s = useChecker()
  const left = unchecked(games).length
  if (s.running)
    return (
      <div className="rounded-2xl bg-panel p-4" data-testid="checking">
        <p className="mb-2 flex justify-between gap-3">
          <span>
            Checking game {Math.min(s.done + 1, s.total)} of {s.total}. You can do other things meanwhile.
          </span>
          <span className="text-muted tabular-nums">{Math.round(((s.done + s.part) / Math.max(1, s.total)) * 100)}%</span>
        </p>
        <div role="progressbar" aria-label="Games checked" aria-valuenow={Math.round(((s.done + s.part) / Math.max(1, s.total)) * 100)} className="mb-3 h-2 overflow-hidden rounded-full bg-raised">
          <div className="h-full rounded-full bg-gold" style={{ width: `${((s.done + s.part) / Math.max(1, s.total)) * 100}%` }} />
        </div>
        <Button className="w-full" onClick={() => checker.stop()}>
          <Square size={16} /> Stop
        </Button>
      </div>
    )
  if (!left)
    return games.some((g) => g.you) ? null : (
      <div className="grid grid-cols-2 gap-2">
        <Button look="gold" onClick={() => go('bots')}>
          Play a bot
        </Button>
        <Button onClick={() => go('import')}>Add your games</Button>
      </div>
    )
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-panel p-3 pl-4">
      <p className="min-w-44 flex-1 leading-snug">
        {s.broken && 'The chess engine stopped working. '}
        {left === 1 ? 'One of your games has' : `${left} of your games have`} not been checked yet.
      </p>
      <div className={`flex gap-2 ${left > SOME * 2 ? 'w-full sm:w-auto' : ''}`}>
        <Button className="flex-1" onClick={() => checker.start(left > SOME * 2 ? SOME : undefined)}>
          <Search size={18} /> {left > SOME * 2 ? `Check the newest ${SOME}` : left === 1 ? 'Check it' : `Check all ${left}`}
        </Button>
        {left > SOME * 2 && (
          <Button className="flex-1" onClick={() => checker.start()}>
            Check all {left}
          </Button>
        )}
      </div>
    </div>
  )
}
