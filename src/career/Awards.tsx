import { useEffect, useState } from 'react'
import { useLearnt } from '../learn/progress'
import { useProgress } from '../puzzles/progress'
import { useDigests } from '../report/digest'
import { go } from '../router'
import { playSound } from '../sound/sound'
import { updateCareer, useCareer } from './career'
import { MedalArt } from './Medal'
import { earnedNow, type Medal } from './medals'

/** Hands out medals as soon as they are earned, whatever page you are on, and shows them one after the other. `hold` keeps them back while a game is going on. */
export function Awards({ hold }: { hold: boolean }) {
  const career = useCareer()
  const puzzles = useProgress()
  const learnt = useLearnt()
  const digests = useDigests()
  const [queue, setQueue] = useState<Medal[][]>([])

  useEffect(() => {
    const now = Date.now()
    const got = earnedNow({ career, puzzles, learnt, digests, now })
    if (!got.length) return
    updateCareer((c) => ({ ...c, medals: { ...c.medals, ...Object.fromEntries(got.map((m) => [m.id, now])) } }))
    // Someone with a history gets everything at once, which is one message and not ten.
    setQueue((q) => [...q, ...(got.length > 3 ? [got] : got.map((m) => [m]))])
  }, [career, puzzles, learnt, digests])

  const shown = hold ? undefined : queue[0]
  useEffect(() => {
    if (!shown) return
    const sound = setTimeout(() => playSound('solved'), 500)
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 4800)
    return () => (clearTimeout(t), clearTimeout(sound))
  }, [shown])

  return (
    // On phones at the top, where there is nothing to press while the end of a game is being read.
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.25rem)] z-50 flex justify-center px-3 wide:top-auto wide:bottom-6">
      {shown && (
        <button
          key={shown[0].id}
          type="button"
          onClick={() => (setQueue((q) => q.slice(1)), go('you'))}
          className="ep-award pointer-events-auto flex max-w-sm items-center gap-3.5 rounded-2xl border border-gold/50 bg-raised py-2.5 pr-5 pl-3 text-left shadow-[0_18px_40px_-10px_rgb(0_0_0/0.8)]"
        >
          <MedalArt medal={shown[0]} earned className="w-13 shrink-0" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-gold">{shown.length > 1 ? `${shown.length} medals` : 'New medal'}</span>
            <span className="block font-display text-lg leading-tight">{shown.length > 1 ? 'You had already earned these' : shown[0].title}</span>
            {shown.length === 1 && <span className="block text-sm leading-snug text-muted">{shown[0].text}</span>}
          </span>
        </button>
      )}
    </div>
  )
}
