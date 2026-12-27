import { Avatar } from '../bots/Avatar'
import { botNamed } from '../bots/custom'
import { Art } from './Art'

const LOOK = { won: ['bg-good', '+'], drawn: ['bg-[#a9b1ba]', '='], lost: ['bg-[#ff7a6b]', '−'] } as const

/** The face of whoever you played, with how it went in the corner. */
export function Outcome({ name, how }: { name: string; how: keyof typeof LOOK | null }) {
  const bot = botNamed(name)
  return (
    <span className="relative shrink-0" aria-hidden="true">
      {bot ? (
        <Avatar spec={bot.avatar} close className="w-11" />
      ) : (
        <span className="grid size-11 place-items-center rounded-[18%] bg-line">
          <Art name="you" plain className="size-6" />
        </span>
      )}
      {how && <span className={`absolute -right-1.5 -bottom-1.5 grid size-5.5 place-items-center rounded-full border-2 border-panel text-[15px] leading-none font-black text-[#1b1a17] ${LOOK[how][0]}`}>{LOOK[how][1]}</span>}
    </span>
  )
}
