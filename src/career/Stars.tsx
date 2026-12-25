import { Star } from 'lucide-react'

export const STAR_TEXT = ['Beat them', 'Beat them without taking a move back', 'Do that with White and with Black']

/** Three stars, of which some are earned. `from` makes the newest ones pop in. */
export function Stars({ n, from = n, size = 16, dim = 'text-line' }: { n: number; from?: number; size?: number; dim?: string }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${n} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <Star
          key={i}
          size={size}
          strokeWidth={i < n ? 1.5 : 2}
          fill={i < n ? 'currentColor' : 'none'}
          className={`${i < n ? '' : dim} ${i >= from && i < n ? 'ep-pop' : ''}`}
          style={i >= from && i < n ? { animationDelay: `${0.35 + (i - from) * 0.25}s` } : undefined}
        />
      ))}
    </span>
  )
}
