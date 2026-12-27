import { Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '../bots/Avatar'
import { dropBot, useMyBots } from '../bots/custom'
import { openingById } from '../bots/openings'
import { ROSTER } from '../bots/roster'
import { STYLE_INFO, type Bot } from '../bots/types'
import { beaten, rosterStars, starsOf, useCareer } from '../career/career'
import { Stars, STAR_TEXT } from '../career/Stars'
import { useLeaveGame } from '../game/LeaveGame'
import { go } from '../router'
import { Button, Dialog } from '../ui/ui'
import { readPrefs, writePrefs } from './newGamePrefs'

const GROUPS: { title: string; from: number; to: number }[] = [
  { title: 'Learning the ropes', from: 0, to: 700 },
  { title: 'Casual', from: 700, to: 1200 },
  { title: 'Club players', from: 1200, to: 1800 },
  { title: 'Experts', from: 1800, to: 2500 },
  { title: 'Good luck', from: 2500, to: 9999 },
]

const grid = 'grid grid-cols-3 gap-2 min-[480px]:grid-cols-4 sm:gap-3 md:grid-cols-6'

export function Bots() {
  const mine = useMyBots()
  const career = useCareer()
  const [open, setOpen] = useState<Bot | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [leave, leaveDialog] = useLeaveGame('A game against a new bot will replace it.')

  const close = () => {
    setOpen(null)
    setDeleting(false)
  }
  const play = (bot: Bot) => {
    close()
    leave(() => {
      writePrefs({ ...readPrefs(), opponent: 'bot', botId: bot.id })
      go('play')
    })
  }
  const card = (bot: Bot) => (
    <li key={bot.id}>
      <button
        type="button"
        onClick={() => setOpen(bot)}
        className="flex h-full w-full flex-col items-center rounded-lg border border-line/60 bg-panel p-3 text-center hover:bg-raised"
      >
        <Avatar spec={bot.avatar} className="w-full" />
        <span className="mt-1.5 line-clamp-2 text-sm leading-tight font-semibold [overflow-wrap:anywhere]">{bot.name}</span>
        <span className="mt-auto pt-0.5 text-sm font-semibold text-gold tabular-nums">{bot.elo}</span>
        <span className="pt-1 text-gold">
          <Stars n={starsOf(career.versus[bot.id])} size={15} />
        </span>
      </button>
    </li>
  )
  const versus = open ? career.versus[open.id] : undefined
  const isMine = !!open && mine.some((b) => b.id === open.id)
  const names = (side: 'w' | 'b') =>
    open?.openings
      .map(openingById)
      .filter((o) => o?.side === side)
      .map((o) => o!.name)
      .join(', ')

  // Bots you made come first. Until then the ready ones do.
  const yours = (
    <section>
      <h2 className="mt-6 mb-3 border-b border-line pb-2 font-display text-xl font-semibold">Made by you</h2>
      <ul className={grid}>
        {mine.map(card)}
        <li>
          <button
            type="button"
            onClick={() => go('bot-editor')}
            className="flex h-full min-h-32 w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line p-2 text-center font-semibold text-gold hover:bg-panel"
          >
            <Plus size={28} /> Create a bot
          </button>
        </li>
      </ul>
    </section>
  )

  return (
    <main className="mx-auto w-full max-w-6xl p-4 pb-10 wide:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h1 className="font-display text-3xl font-semibold">Play Computer</h1>
        <p className="flex items-center gap-4 font-semibold" data-testid="bots-progress">
          <span>
            <b className="text-gold tabular-nums">{beaten(career)}</b> of {ROSTER.length} beaten
          </span>
          <span className="flex items-center gap-1.5">
            <Star size={17} fill="currentColor" className="text-gold" />
            <span className="tabular-nums">
              {rosterStars(career)} of {ROSTER.length * 3}
            </span>
          </span>
        </p>
      </div>

      {!!mine.length && yours}
      {GROUPS.map((g) => (
        <section key={g.title}>
          <h2 className="mt-6 mb-3 border-b border-line pb-2 font-display text-xl font-semibold">{g.title}</h2>
          <ul className={grid}>{ROSTER.filter((b) => b.elo >= g.from && b.elo < g.to).map(card)}</ul>
        </section>
      ))}
      {!mine.length && yours}

      <Dialog open={!!open} title={open?.name ?? ''} onClose={close}>
        {open && (
          <>
            <div className="flex gap-4">
              <Avatar spec={open.avatar} className="w-28 shrink-0 self-start" />
              <div className="min-w-0">
                <p className="text-3xl leading-none font-extrabold text-gold tabular-nums">{open.elo}</p>
                <p className="mt-2 font-semibold">{STYLE_INFO[open.style].name}</p>
                <p className="text-sm text-muted">{STYLE_INFO[open.style].about}</p>
              </div>
            </div>
            {open.about && <p className="mt-4">{open.about}</p>}
            <dl className="mt-3 space-y-1 text-sm">
              {(['w', 'b'] as const).map((c) => (
                <div key={c} className="flex gap-2">
                  <dt className="shrink-0 text-muted">{c === 'w' ? 'As White' : 'As Black'}</dt>
                  <dd>{names(c) || 'No favourites'}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-4 space-y-1.5 rounded-xl bg-raised p-3 text-sm" aria-label="Stars">
              {STAR_TEXT.map((text, i) => {
                const has = [!!versus?.won, !!versus && (versus.w || versus.b), !!versus && versus.w && versus.b][i]
                return (
                  <li key={text} className={`flex items-center gap-2.5 ${has ? '' : 'text-muted'}`}>
                    <Star size={18} fill={has ? 'currentColor' : 'none'} className={has ? 'text-gold' : ''} aria-label={has ? 'Earned' : 'Not yet'} />
                    {text}
                  </li>
                )
              })}
              {versus && (
                <li className="border-t border-line pt-2 text-muted">
                  Your record: {versus.won} won, {versus.drawn} drawn, {versus.lost} lost
                </li>
              )}
            </ul>
            <Button look="gold" className="mt-5 min-h-13 w-full text-lg" onClick={() => play(open)}>
              Play {open.name}
            </Button>
            {isMine &&
              (deleting ? (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Button onClick={() => setDeleting(false)}>Keep</Button>
                  <Button look="danger" onClick={() => (dropBot(open.id), close())}>
                    Delete for good
                  </Button>
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Button onClick={() => go('bot-editor', open.id)}>
                    <Pencil size={17} /> Edit
                  </Button>
                  <Button onClick={() => setDeleting(true)}>
                    <Trash2 size={17} /> Delete
                  </Button>
                </div>
              ))}
          </>
        )}
      </Dialog>
      {leaveDialog}
    </main>
  )
}
