import { Check, X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Color } from '../core/types'
import { usePieces } from '../look/paint'

/** What is going on under an exercise: whose move it is, or how it went, clear from the corner of an eye. */
export function Say({ tone = 'plain', side, title, children }: { tone?: 'plain' | 'good' | 'bad'; side?: Color; title: ReactNode; children?: ReactNode }) {
  const piece = usePieces()
  return (
    <div
      key={tone}
      className={`flex items-center gap-3 rounded-2xl p-3 ${tone === 'plain' ? 'bg-panel wide:bg-raised' : tone === 'good' ? 'ep-cheer bg-[color-mix(in_srgb,var(--color-good)_22%,var(--color-panel))]' : 'ep-shake bg-[color-mix(in_srgb,var(--color-danger)_20%,var(--color-panel))]'}`}
      data-tone={tone}
    >
      {tone === 'plain' ? (
        side && (
          <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${side === 'w' ? 'bg-[#a8764c]' : 'bg-[#ecdfc6]'}`}>
            <img src={piece(side, 'k')} alt="" className="size-10" />
          </span>
        )
      ) : (
        <span className={`grid size-11 shrink-0 place-items-center rounded-full text-ground ${tone === 'good' ? 'bg-good' : 'bg-danger'}`}>{tone === 'good' ? <Check size={26} strokeWidth={3.5} /> : <X size={26} strokeWidth={3.5} />}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg leading-tight">{title}</p>
        {children && <div className="mt-0.5 text-sm leading-snug text-muted">{children}</div>}
      </div>
    </div>
  )
}
