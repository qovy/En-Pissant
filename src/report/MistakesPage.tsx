import { book as bookDeed } from '../career/career'
import { Chess } from 'chess.js'
import { useEffect, useMemo, useState } from 'react'
import { playUci } from '../coach/exchange'
import { importPgn } from '../core/pgn'
import { useLiveEngine } from '../review/live'
import { RetryMistakes, type Case, type Outcome } from '../review/RetryMistakes'
import { go } from '../router'
import { getGames } from '../storage/games'
import { Button } from '../ui/ui'
import { CheckGames } from './CheckGames'
import { getDigests, practised, updateDigests, useDigests } from './digest'
import { dueMistakes, ownMistakes, type OwnMistake } from './stats'

const ROUND = 15
type OwnCase = Case & { id: string; at: number }

/** Null when the saved game and what is known about it do not fit together. */
export function toCase({ game: g, mistake: m }: OwnMistake): OwnCase | null {
  try {
    const game = importPgn(g.pgn)
    const chess = new Chess(game.startFen)
    const ucis = game.moves.map((x) => x.from + x.to + (x.promotion ?? ''))
    ucis.slice(0, m.at).forEach((u) => playUci(chess, u))
    const fen = chess.fen()
    if (!ucis[m.at] || chess.turn() !== g.you) return null
    const lines = m.before[1].map(([score, pv]) => ({ score, pv: pv.split(' '), move: pv.split(' ')[0] }))
    for (const l of lines) playUci(new Chess(fen), l.move)
    return {
      id: g.id, at: m.at, startFen: game.startFen, moves: ucis.slice(0, m.at), fen, uci: ucis[m.at], before: { score: m.before[0], lines }, loss: m.loss, side: g.you!,
      from: `Against ${g.you === 'w' ? g.black : g.white}, ${new Date(g.endedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}`,
    }
  } catch {
    return null
  }
}

/** The positions you got wrong, until you get them right. */
export function MistakesPage() {
  const digests = useDigests()
  const [round, setRound] = useState<OwnCase[] | null>(null)
  const { ask } = useLiveEngine(null, 1)
  const all = useMemo(() => ownMistakes(getGames(), digests), [digests])
  const [now, setNow] = useState(() => Date.now())
  const due = useMemo(() => dueMistakes(all, now), [all, now])
  // Coming back to the page later in the day should not show old numbers.
  useEffect(() => setNow(Date.now()), [round])

  const start = (from: OwnMistake[]) => setRound(from.slice(0, ROUND).flatMap((m) => toCase(m) ?? []))
  const booked = (c: Case, how: Outcome) => {
    if (how === 'found') bookDeed('learn')
    const { id, at } = c as OwnCase
    const d = getDigests()[id]
    if (d) updateDigests((x) => ({ ...x, [id]: { ...d, mistakes: d.mistakes.map((m) => (m.at === at ? practised(m, how === 'found', Date.now()) : m)) } }))
  }

  if (round?.length) return <RetryMistakes cases={round} title="Your mistakes" back="Stop here" ask={ask} onResult={booked} onClose={() => setRound(null)} />

  const learnt = all.filter((m) => m.mistake.learnt).length
  const later = all.filter((m) => !m.mistake.learnt && m.mistake.due > now).sort((a, b) => a.mistake.due - b.mistake.due)
  return (
    <main className="mx-auto w-full max-w-xl space-y-4 p-4 pb-10">
      <h1 className="font-display text-3xl font-semibold">Your mistakes</h1>
      <p className="text-muted">
        Positions from your own games where you went wrong. Find a better move, and each one comes back after a few days, then after weeks, until it sticks.
      </p>
      {all.length ? (
        <>
          <dl className="grid grid-cols-3 gap-2 text-center" data-testid="mistake-counts">
            {[
              [due.length, 'ready now'],
              [later.length, 'coming back'],
              [learnt, 'learnt'],
            ].map(([n, label]) => (
              <div key={label} className="flex flex-col-reverse rounded-2xl bg-panel p-3">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="text-3xl font-extrabold text-gold tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
          {due.length ? (
            <Button look="gold" className="min-h-13 w-full text-lg" onClick={() => start(due)}>
              Practise {Math.min(ROUND, due.length)} now
            </Button>
          ) : (
            <>
              <p>
                {later.length
                  ? `You are up to date. The next one comes back on ${new Date(later[0].mistake.due).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}.`
                  : 'You have learnt every one of them.'}
              </p>
              {!!later.length && (
                <Button className="w-full" onClick={() => start(later)}>
                  Practise early
                </Button>
              )}
            </>
          )}
        </>
      ) : (
        <p className="rounded-2xl bg-panel p-4">None yet. Play some games against bots, or add your games from another site, and have them checked.</p>
      )}
      <CheckGames />
      <Button className="w-full bg-transparent text-muted" onClick={() => go('report')}>
        See your report
      </Button>
    </main>
  )
}
