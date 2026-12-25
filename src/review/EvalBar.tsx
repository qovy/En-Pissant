import { winChance } from '../coach/analyst'
import type { Color } from '../core/types'
import { evalText, standing } from './comment'

/** Lies on its side above the board on phones, where width is precious, and stands beside it elsewhere. */
export function EvalBar({ white, orientation }: { white: number | null; orientation: Color }) {
  const share = white === null ? 50 : Math.min(98, Math.max(2, winChance(white)))
  const flipped = orientation === 'b'
  const up = white !== null && white >= 0
  return (
    <div
      role="img"
      data-testid="eval"
      aria-label={white === null ? 'Evaluation not ready yet' : `Evaluation ${evalText(white)}: ${standing(white)}`}
      style={{ '--share': `${share}%` } as React.CSSProperties}
      className="relative h-5 w-full overflow-hidden rounded-sm bg-[#4b4334] text-xs leading-5 font-bold tabular-nums wide:h-auto wide:w-6 wide:shrink-0 wide:text-[0.6875rem]"
    >
      <div
        className={`absolute bg-[#fff6e0] transition-all duration-300 motion-reduce:transition-none max-wide:inset-y-0 max-wide:w-(--share) wide:inset-x-0 wide:h-(--share) ${
          flipped ? 'max-wide:right-0 wide:top-0' : 'max-wide:left-0 wide:bottom-0'
        }`}
      />
      {white !== null && (
        <span
          className={`absolute px-1.5 wide:inset-x-0 wide:px-0 wide:text-center ${up ? 'text-[#2a1c0a]' : 'text-[#f8f0da]'} ${
            // The number sits on the leading side's own end.
            up !== flipped ? 'max-wide:left-0 wide:bottom-0' : 'max-wide:right-0 wide:top-0'
          }`}
        >
          {evalText(white).replace(/^[+-]/, '')}
        </span>
      )}
    </div>
  )
}
