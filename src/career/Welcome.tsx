import { ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'
import { MiniBoard } from '../board/MiniBoard'
import { NEW_RATING } from '../core/glicko'
import { setLook, useLook } from '../look/look'
import { READY } from '../look/ready'
import { getProgress, update } from '../puzzles/progress'
import { go, toTop } from '../router'
import { makeStore } from '../storage/store'
import { LookPicture } from '../style/pictures'
import { Button, Logo } from '../ui/ui'
import { chooseLevel, LEVELS, updateCareer, type LevelId } from './career'

/** Whether the first visit is over, also for people who would rather not answer. */
const met = makeStore('met', (x) => x === true)
export const useMet = met.use

const NOTE: Record<LevelId, string> = {
  new: 'Start with the first lesson',
  rules: 'Friendly opponents, simple puzzles',
  casual: 'A fair fight from the first game',
  club: 'Opponents who punish mistakes',
  strong: 'Straight to the hard ones',
}
const LOOKS = ['classic', 'signature', 'paper', 'neon', 'marble', 'throne'].map((id) => READY.find((r) => r.id === id)!)
const SCENE = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R w KQkq - 0 5'

/** The first visit: how well you play, then how it should look. */
export function Welcome() {
  const [level, setLevel] = useState<LevelId | null>(null)
  const look = useLook()
  const choose = (id: LevelId, rating: number) => {
    updateCareer((c) => chooseLevel(c, id))
    const p = getProgress()
    if (!p.history.length) update((x) => ({ ...x, rating: { ...NEW_RATING, rating: Math.max(400, rating) } }))
    setLevel(id)
    toTop()
  }
  const done = () => {
    met.update(() => true)
    toTop()
    if (level === 'new') go('learn', 'board')
  }
  return (
    <main data-focus data-testid="welcome" className="mx-auto grid min-h-full w-full max-w-6xl content-start gap-x-14 gap-y-5 px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] wide:grid-cols-2 wide:content-center wide:px-10">
      <div className="max-wide:contents">
        <header className="flex items-center gap-2.5 wide:mb-6">
          <Logo size={34} />
          <span className="font-display text-2xl leading-none">En Pissant</span>
          <button type="button" onClick={done} className="ml-auto min-h-11 rounded-xl px-2 font-semibold text-muted hover:text-ink">
            Skip
          </button>
        </header>
        {/* On phones only the middle of the board shows, so that the answers fit under it. */}
        <div className="relative overflow-hidden rounded-2xl max-wide:-mx-5 max-wide:h-[min(21vh,13rem)] max-wide:rounded-none">
          <MiniBoard fen={SCENE} className="w-full max-wide:absolute max-wide:top-1/2 max-wide:-translate-y-1/2 max-wide:rounded-none wide:mx-auto wide:max-w-[min(100%,calc(var(--room)-9rem))]" />
          <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-ground to-transparent to-45% wide:hidden" />
        </div>
      </div>
      {level === null ? (
        <section key="level" aria-labelledby="hello" className="ep-screen self-center">
          <h1 id="hello" className="font-display text-[2rem] leading-[1.1] text-balance wide:text-5xl">
            How well do you play?
          </h1>
          <p className="mt-2 mb-4 text-muted wide:mb-6 wide:text-lg">Opponents and puzzles will suit you from the start, and adjust as you play. No account needed.</p>
          <div className="grid gap-2">
            {LEVELS.map((l) => (
              <button key={l.id} type="button" onClick={() => choose(l.id, l.rating)} className="ep-key group flex min-h-15 items-center gap-3 rounded-2xl bg-panel px-4 py-2 text-left hover:bg-raised">
                <span className="min-w-0 flex-1">
                  <span className="block leading-tight font-semibold">{l.name}</span>
                  <span className="block text-sm text-muted">{NOTE[l.id]}</span>
                </span>
                <ArrowRight size={20} className="shrink-0 text-muted transition-transform group-hover:translate-x-1" />
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section key="look" aria-labelledby="hello" className="ep-screen self-center">
          <h1 id="hello" className="font-display text-[2rem] leading-[1.1] text-balance wide:text-5xl">
            Make it yours
          </h1>
          <p className="mt-2 mb-4 text-muted wide:mb-6 wide:text-lg">Pick a look. Pieces, boards, colours and sounds can all be changed one by one later.</p>
          <div className="grid grid-cols-2 gap-2.5 min-[480px]:grid-cols-3">
            {LOOKS.map((r) => {
              const on = JSON.stringify(r.look) === JSON.stringify(look)
              return (
                <button key={r.id} type="button" aria-pressed={on} onClick={() => setLook(r.look)} className="overflow-hidden rounded-2xl border-2 border-line text-left aria-pressed:border-gold">
                  <LookPicture look={r.look} />
                  <span className="flex min-h-10 items-center gap-1.5 bg-panel px-2.5 text-sm font-semibold">
                    {on && <Check size={16} strokeWidth={3} className="shrink-0 text-gold" />}
                    <span className="truncate">{r.name}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <div className="sticky bottom-0 bg-ground pt-3 pb-1">
            <Button look="gold" className="min-h-14 w-full text-lg" onClick={done}>
              {level === 'new' ? 'Start the first lesson' : 'Let’s play'}
            </Button>
          </div>
        </section>
      )}
    </main>
  )
}
