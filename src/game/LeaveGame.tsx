import { useState, type ReactNode } from 'react'
import { Button, Dialog } from '../ui/ui'
import { session } from './session'

/** Runs an action that replaces the current game, after asking when there is something to lose. */
export function useLeaveGame(why: string): [(then: () => void) => void, ReactNode] {
  const [pending, setPending] = useState<(() => void) | null>(null)
  const run = (then: () => void) => {
    session.close()
    then()
  }
  const ask = (then: () => void) => {
    const { game } = session
    if (game && !game.over && game.state.plies.length) setPending(() => then)
    else run(then)
  }
  const dialog = (
    <Dialog open={!!pending} title="Leave your current game?" onClose={() => setPending(null)}>
      <p className="mb-4 text-muted">You have a game in progress. {why}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => setPending(null)}>Keep my game</Button>
        <Button look="danger" onClick={() => run(pending!)}>
          Replace it
        </Button>
      </div>
    </Dialog>
  )
  return [ask, dialog]
}
