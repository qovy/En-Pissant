import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '../bots/Avatar'
import { dropBot, useMyBots } from '../bots/custom'
import { openingById } from '../bots/openings'
import { ROSTER } from '../bots/roster'
import { STYLE_INFO, type Bot } from '../bots/types'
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
        className="flex h-full w-full flex-col items-center rounded-2xl bg-panel p-2 text-center hover:bg-raised"
      >
        <Avatar spec={bot.avatar} className="w-full" />
        <span className="mt-1.5 line-clamp-2 text-sm leading-tight font-semibold [overflow-wrap:anywhere]">{bot.name}</span>
        <span className="mt-auto pt-0.5 text-sm font-semibold text-gold tabular-nums">{bot.elo}</span>
      </button>
    </li>
  )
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
      <h2 className="mt-6 mb-2 font-display text-xl font-semibold">Made by you</h2>
      <ul className={grid}>
        {mine.map(card)}
        <li>
          <button
            type="button"
            onClick={() => go('bot-editor')}
            className="flex h-full min-h-32 w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line p-2 text-center font-semibold text-gold hover:bg-panel"
          >
            <Plus size={28} /> Create a bot
          </button>
        </li>
      </ul>
    </section>
  )

  return (
    <main className="mx-auto w-full max-w-6xl p-4 pb-10 wide:p-6">
      <h1 className="font-display text-3xl font-semibold">Bots</h1>

      {!!mine.length && yours}
      {GROUPS.map((g) => (
        <section key={g.title}>
          <h2 className="mt-6 mb-2 font-display text-xl font-semibold">{g.title}</h2>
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
