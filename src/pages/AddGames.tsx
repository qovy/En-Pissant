import { ListPlus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { bring, playersIn } from '../report/bring'
import { go } from '../router'
import { KEEP } from '../storage/games'
import { Button, field } from '../ui/ui'

/** Takes a whole file of games into your own list. */
export function AddGames({ pgns }: { pgns: string[] }) {
  const players = useMemo(() => playersIn(pgns), [pgns])
  const [you, setYou] = useState(players[0]?.name ?? '')
  const [done, setDone] = useState<number | null>(null)
  const [result, setResult] = useState<{ added: number; usable: number; skipped: number } | null>(null)
  const gone = useRef(false)
  useEffect(() => {
    gone.current = false
    return () => void (gone.current = true)
  }, [])
  const add = async () => {
    setResult(null)
    setDone(0)
    const r = await bring(pgns, you, setDone, () => gone.current)
    if (!r) return
    setDone(null)
    setResult(r)
  }
  if (!players.length) return null
  return (
    <div className="space-y-3 rounded-2xl bg-panel p-4" data-testid="add-games">
      <label className="block">
        <span className="mb-1 block font-medium">Which player are you?</span>
        <select className={field} value={you} disabled={done !== null} onChange={(e) => (setYou(e.target.value), setResult(null))}>
          {players.slice(0, 200).map((p) => (
            <option key={p.name} value={p.name}>
              {p.name} ({p.games} {p.games === 1 ? 'game' : 'games'})
            </option>
          ))}
        </select>
      </label>
      {result ? (
        <>
          <p role="status">
            {result.added ? `${result.added.toLocaleString('en')} ${result.added === 1 ? 'game' : 'games'} added.` : 'Nothing new to add.'}
            {result.added < result.usable && ` ${(result.usable - result.added).toLocaleString('en')} were here already or did not fit. There is room for ${KEEP}, and the newest come first.`}
            {!!result.skipped && ` ${result.skipped.toLocaleString('en')} were left out: not yours, not finished, or not standard chess.`}
          </p>
          <Button look="gold" className="w-full" onClick={() => go('report')}>
            See your report
          </Button>
        </>
      ) : (
        <Button look="gold" className="w-full" disabled={done !== null} onClick={() => void add()}>
          <ListPlus size={20} /> {done === null ? 'Add them all to your games' : `Reading ${done} of ${pgns.length}…`}
        </Button>
      )}
    </div>
  )
}
