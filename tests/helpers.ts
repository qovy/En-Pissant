import { Game } from '../src/core/game'
import { DEFAULT_POSITION } from '../src/core/rules'
import type { TimeControl } from '../src/core/timeControl'
import type { MoveInput } from '../src/core/types'

export function game(startFen = DEFAULT_POSITION, timeControl: TimeControl = null) {
  return new Game({
    id: 't',
    players: { w: { kind: 'human', name: 'A' }, b: { kind: 'human', name: 'B' } },
    timeControl,
    startFen,
    startedAt: 0,
  })
}
/** Plays moves written as e2e4 or e7e8q, failing the test if one is refused. */
export function play(g: Game, moves: string, now?: number) {
  for (const m of moves.split(' ')) {
    const input = { from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] } as MoveInput
    if (!g.move(input, now)) throw new Error(`refused ${m}`)
  }
  return g
}
