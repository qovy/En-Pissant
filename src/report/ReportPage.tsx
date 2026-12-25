import { ArrowRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { importPgn } from '../core/pgn'
import { colorName, type Color } from '../core/types'
import { openReplay } from '../pages/replayState'
import { go } from '../router'
import { useGames, type SavedGame } from '../storage/games'
import { Button, Choices } from '../ui/ui'
import { CheckGames } from './CheckGames'
import { KINDS, PHASES, useDigests } from './digest'
import { dueMistakes, ownMistakes, report, weakest, type Report, type Tally } from './stats'

const HELP = [
  { text: 'Learn a few openings by heart', to: () => go('learn', 'courses') },
  { text: 'Middlegame puzzles are the best cure', to: () => go('puzzles', 'theme-middlegame') },
  { text: 'Practise endings against the engine', to: () => go('learn', 'drills') },
]
const open = (g: SavedGame) => {
  openReplay(importPgn(g.pgn), g.pgn, g.you)
  go('review')
}

export function ReportPage() {
  const games = useGames()
  const digests = useDigests()
  const [side, setSide] = useState<Color | 'both'>('both')
  const [span, setSpan] = useState<'20' | '100' | 'all'>('all')
  const r = useMemo(() => report(games, digests, side === 'both' ? null : side, span === 'all' ? undefined : Number(span)), [games, digests, side, span])
  const own = games.filter((g) => g.you).length
  const due = dueMistakes(ownMistakes(games, digests), Date.now()).length
  const weak = weakest(r.phases)

  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 p-4 pb-10 wide:p-6">
      <h1 className="font-display text-3xl font-semibold">Your report</h1>
      {!own ? (
        <>
          <p className="rounded-2xl bg-panel p-4">
            Play a few games against bots, or add your games from chess.com, Lichess or anywhere else. Then this page shows how accurately you play, which openings suit you and which mistakes you make most.
          </p>
          <CheckGames />
        </>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Choices label="Games" value={span} onChange={setSpan} options={[{ value: '20', label: 'Last 20' }, { value: '100', label: 'Last 100' }, { value: 'all', label: 'All' }]} />
            <Choices label="Played as" value={side} onChange={setSide} options={[{ value: 'both', label: 'Both' }, { value: 'w', label: 'White' }, { value: 'b', label: 'Black' }]} />
          </div>
          <CheckGames />

          <div className="gap-4 space-y-4 lg:columns-2 [&>section]:break-inside-avoid">
          <section aria-label="Results" className="rounded-2xl bg-panel p-4">
            <div className="mb-3 flex items-end justify-between gap-4">
              <div>
                <p className="text-sm text-muted">Average accuracy</p>
                <p className="text-4xl leading-none font-extrabold text-gold tabular-nums" data-testid="report-accuracy">
                  {r.accuracy === null ? '–' : r.accuracy.toFixed(1)}
                </p>
              </div>
              <p className="text-right text-sm text-muted">
                {r.games} {r.games === 1 ? 'game' : 'games'}
                <br />
                {r.checked.length} checked
              </p>
            </div>
            <Results {...r.total} />
          </section>

          {!!r.checked.length && (
            <>
              <Trend checked={r.checked} />
              <section aria-label="Parts of the game" className="rounded-2xl bg-panel p-4" data-testid="phases">
                <h2 className="mb-3 font-display text-xl font-semibold">Parts of the game</h2>
                <ul className="space-y-3">
                  {PHASES.map((name, i) => {
                    const p = r.phases[i]
                    return (
                      <li key={name} className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3">
                        <span className="font-medium">{name}</span>
                        <span className="h-2.5 overflow-hidden rounded-full bg-raised">
                          {/* Hardly anybody is below 40, so the bar starts there. The number says the rest. */}
                          {p !== null && <span className="block h-full rounded-full bg-gold" style={{ width: `${Math.max(3, ((p - 40) / 60) * 100)}%` }} />}
                        </span>
                        <span className="text-right font-semibold tabular-nums">{p === null ? '–' : p.toFixed(0)}</span>
                      </li>
                    )
                  })}
                </ul>
                <p className="mt-3 text-sm text-muted">Average accuracy of your moves, from 0 to 100.</p>
                {weak !== null && (
                  <button type="button" onClick={HELP[weak].to} className="mt-3 flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-raised px-3 py-2 text-left hover:bg-line" data-testid="advice">
                    <span>
                      The {PHASES[weak].toLowerCase()} costs you the most. <b className="text-gold">{HELP[weak].text}</b>
                    </span>
                    <ArrowRight size={20} className="shrink-0 text-gold" />
                  </button>
                )}
              </section>

              <section aria-label="Your mistakes" className="rounded-2xl bg-panel p-4" data-testid="kinds">
                <h2 className="mb-1 font-display text-xl font-semibold">What goes wrong</h2>
                {r.kinds.length ? (
                  <>
                    <p className="mb-2 text-sm text-muted">Mistakes and blunders by what happened. Tap one for puzzles about it.</p>
                    <ul className="space-y-1.5">
                      {r.kinds.map(({ kind, count }) => (
                        <li key={kind}>
                          <button type="button" onClick={() => go('puzzles', `theme-${KINDS[kind].theme}`)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl bg-raised px-3 text-left hover:bg-line">
                            <span className="font-medium">{KINDS[kind].name}</span>
                            <span className="flex items-center gap-2 font-semibold tabular-nums">
                              {count} <ArrowRight size={18} className="text-gold" />
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <Button look="gold" className="mt-3 w-full" onClick={() => go('mistakes')}>
                      {due ? `Practise your own mistakes (${due} ready)` : 'Practise your own mistakes'}
                    </Button>
                  </>
                ) : (
                  <p>No mistakes or blunders in these games. Well played.</p>
                )}
              </section>

              <section aria-label="Openings" className="rounded-2xl bg-panel p-4" data-testid="openings">
                <h2 className="mb-2 font-display text-xl font-semibold">Your openings</h2>
                <Openings rows={r.openings} />
              </section>
            </>
          )}
          </div>
        </>
      )}
    </main>
  )
}

/** Won, drawn and lost, as words and as one bar. */
function Results({ won, drawn, lost }: Tally) {
  const all = won + drawn + lost
  if (!all) return null
  return (
    <>
      <span className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
        {!!won && <span style={{ flexGrow: won }} className="basis-0 bg-gold" />}
        {!!drawn && <span style={{ flexGrow: drawn }} className="basis-0 bg-muted" />}
        {!!lost && <span style={{ flexGrow: lost }} className="basis-0 bg-line" />}
      </span>
      <span className="mt-1.5 flex justify-between text-sm font-medium">
        <span>{won} won</span>
        <span>{drawn} drawn</span>
        <span>{lost} lost</span>
      </span>
    </>
  )
}

/** Accuracy of each checked game, oldest first. Every dot opens its game. */
function Trend({ checked }: { checked: Report['checked'] }) {
  const list = checked.slice(-40)
  const [on, setOn] = useState<number | null>(null)
  if (list.length < 2) return null
  const low = Math.max(0, Math.floor((Math.min(...list.map((c) => c.digest.accuracy)) - 5) / 10) * 10)
  const x = (i: number) => 2 + (i / (list.length - 1)) * 96
  const y = (a: number) => 100 - ((a - low) / (100 - low)) * 100
  const shown = on === null ? null : list[on]
  return (
    <section aria-label="Accuracy over time" className="rounded-2xl bg-panel p-4" data-testid="trend">
      <h2 className="font-display text-xl font-semibold">Accuracy, game by game</h2>
      <p className="min-h-6 truncate text-sm text-muted" aria-live="polite">
        {shown
          ? `${shown.digest.accuracy.toFixed(1)} against ${shown.game.you === 'w' ? shown.game.black : shown.game.white}, ${new Date(shown.game.endedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`
          : 'Tap a dot to open the game.'}
      </p>
      <div className="mt-3 grid grid-cols-[1.75rem_1fr] gap-2">
        <div className="relative h-36 text-right text-xs text-muted tabular-nums" aria-hidden="true">
          {[100, (100 + low) / 2, low].map((v, i) => (
            <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${i * 50}%` }}>
              {Math.round(v)}
            </span>
          ))}
        </div>
        <div className="relative h-36">
          {[0, 50, 100].map((t) => (
            <span key={t} className="absolute inset-x-0 border-t border-line" style={{ top: `${t}%` }} />
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
            <polyline points={list.map((c, i) => `${x(i)},${y(c.digest.accuracy)}`).join(' ')} fill="none" stroke="var(--color-gold)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {list.map((c, i) => (
            <button
              key={c.game.id}
              type="button"
              aria-label={`Accuracy ${c.digest.accuracy.toFixed(1)} against ${c.game.you === 'w' ? c.game.black : c.game.white}. Open the game`}
              onClick={() => open(c.game)}
              onPointerEnter={() => setOn(i)}
              onPointerLeave={() => setOn(null)}
              onFocus={() => setOn(i)}
              onBlur={() => setOn(null)}
              // As wide as there is room for, so a thumb finds it.
              className="group absolute inset-y-0 -translate-x-1/2"
              style={{ left: `${x(i)}%`, width: `${96 / (list.length - 1)}%`, maxWidth: '3rem' }}
            >
              <span className="absolute left-1/2 size-2.5 -translate-1/2 rounded-full border-2 border-panel bg-gold transition-transform group-hover:scale-160 group-focus-visible:scale-160" style={{ top: `${y(c.digest.accuracy)}%`, boxSizing: 'content-box' }} />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

function Openings({ rows }: { rows: Report['openings'] }) {
  const [most, setMost] = useState(6)
  if (!rows.length) return <p>None of these games followed a named opening.</p>
  return (
    <>
      <ul className="divide-y divide-line">
        {rows.slice(0, most).map((o) => (
          <li key={o.side + o.name} className="py-3">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <span className="min-w-0 font-medium">
                {o.name} <span className="text-sm font-normal text-muted">as {colorName(o.side)}</span>
              </span>
              <span className="shrink-0 text-sm text-muted tabular-nums">accuracy {o.accuracy.toFixed(0)}</span>
            </div>
            <Results {...o} />
          </li>
        ))}
      </ul>
      {rows.length > most && (
        <Button className="mt-2 w-full" onClick={() => setMost(most + 20)}>
          Show more
        </Button>
      )}
    </>
  )
}
