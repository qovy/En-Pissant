import type { ReactNode } from 'react'

/** Speech, hanging under the head or name it belongs to. The tail points up, `tail` pixels from the left. */
export function Bubble({ children, tail = 22, tone = 'plain', className = '', ...rest }: { children: ReactNode; tail?: number; tone?: 'plain' | 'loud'; className?: string; 'data-testid'?: string }) {
  return (
    <div {...rest} className={`ep-bubble relative rounded-2xl ${tone === 'loud' ? 'bg-main text-on-main' : 'bg-ink text-ground'} ${className}`}>
      <svg aria-hidden="true" width="18" height="10" viewBox="0 0 18 10" className={`absolute -top-[9px] ${tone === 'loud' ? 'text-gold' : 'text-ink'}`} style={{ left: tail - 9 }}>
        <path d="M0 10 C6 9 8 4 7 0 C10 4 13 9 18 10 Z" fill="currentColor" />
      </svg>
      {children}
    </div>
  )
}
