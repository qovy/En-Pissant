import { Avatar } from '../bots/Avatar'
import { STYLE_INFO, type Bot } from '../bots/types'
import { Bubble } from '../ui/Bubble'

/** Wide screens: the opponent at the top of the panel, with what was said last under their name. */
export function BotCard({ bot, speech, thinking }: { bot: Bot; speech?: string; thinking: boolean }) {
  return (
    <section aria-label="Opponent" className="border-b border-line/60 p-4 short:p-2" data-testid="bot-card">
      <div className="flex items-center gap-3.5">
        <Avatar spec={bot.avatar} className={`w-20 shrink-0 short:w-12 ${thinking ? 'ring-3 ring-gold' : ''}`} />
        <div className="min-w-0">
          <p className="truncate font-display text-xl leading-tight">{bot.name}</p>
          <p className="text-muted">
            <b className="text-gold tabular-nums">{bot.elo}</b> {STYLE_INFO[bot.style].name}
          </p>
        </div>
      </div>
      {speech && (
        <Bubble key={speech} tail={40} className="mt-3 px-4 py-2.5 leading-snug font-medium short:mt-2 short:px-3 short:py-1.5 short:text-sm" data-testid="speech">
          {speech}
        </Bubble>
      )}
    </section>
  )
}
