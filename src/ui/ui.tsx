import { ArrowLeft, X } from 'lucide-react'
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react'
import { Art, type ArtName } from './Art'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { look?: 'gold' | 'plain' | 'danger'; ref?: Ref<HTMLButtonElement> }

const LOOKS = {
  gold: 'bg-main text-on-main hover:bg-main-lit',
  plain: 'bg-raised text-ink hover:bg-line',
  danger: 'bg-danger text-ground hover:brightness-110',
}

export function Button({ look = 'plain', className = '', ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition-colors disabled:opacity-45 ${LOOKS[look]} ${className}`}
      {...rest}
    />
  )
}

/** A large way in to another part of the app. As a `tile` the picture sits on top on phones, so two fit side by side. */
export function Card(props: { art: ArtName; title: string; children: ReactNode; big?: boolean; tile?: boolean; className?: string; onClick: () => void }) {
  const { art, title, children, big, tile, className = '', onClick } = props
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3.5 rounded-2xl p-3.5 text-left ${big ? 'bg-main text-on-main hover:bg-main-lit sm:p-4' : 'ep-key bg-panel hover:bg-raised'} ${tile ? 'max-sm:flex-col max-sm:items-start max-sm:gap-2.5 max-sm:pb-4' : ''} ${className}`}
    >
      {big ? (
        <span className="shrink-0 rounded-2xl bg-ground/90 p-2 [html[data-theme=light]_&]:bg-white/90">
          <Art name={art} className="size-11" />
        </span>
      ) : (
        <Art name={art} className="size-11" />
      )}
      <span className="min-w-0">
        <span className={`block font-display leading-tight font-semibold ${big ? 'text-2xl' : 'text-lg'}`}>{title}</span>
        <span className={`block text-sm leading-snug ${big ? 'font-medium' : 'text-muted'}`}>{children}</span>
      </span>
    </button>
  )
}

/** The top line of a panel: a way back, a title, and room for something on the right. */
export function PanelHead(props: { back: string; onBack: () => void; title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center gap-2">
      <button type="button" aria-label={props.back} onClick={props.onBack} className="-ml-2 grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-raised hover:text-ink">
        <ArrowLeft size={22} />
      </button>
      <h1 className="min-w-0 flex-1 truncate font-display text-xl font-semibold">{props.title}</h1>
      {props.children}
    </div>
  )
}

const WIDTH = { s: 'max-w-2xl', m: 'max-w-4xl', l: 'max-w-6xl' }

/**
 * Every page that scrolls: the same top bar, margins and widths everywhere. The bar stays in sight on phones.
 * `up` is the way back. With `phone` only phones show it, because the menu at the side has the page itself.
 */
export function Page(props: { title: string; up?: { label: string; to: () => void; phone?: boolean }; aside?: ReactNode; lead?: ReactNode; size?: keyof typeof WIDTH; className?: string; children: ReactNode }) {
  const { title, up, aside, lead, size = 'm', className = '', children } = props
  return (
    <main className={`mx-auto w-full px-4 pb-10 wide:px-8 wide:pt-4 short:px-4 short:pt-0 ${WIDTH[size]} ${className}`}>
      <header className="ep-bar -mx-4 mb-2 flex min-h-15 items-center gap-1 px-4 wide:mx-0 wide:mb-3 wide:px-0">
        {up && (
          <button type="button" aria-label={up.label} onClick={up.to} className={`-ml-2.5 grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-raised ${up.phone ? 'wide:hidden' : ''}`}>
            <ArrowLeft size={23} />
          </button>
        )}
        <h1 className={`min-w-0 flex-1 truncate font-display leading-tight wide:text-[2rem] ${up ? 'text-[1.35rem]' : 'text-[1.75rem]'}`}>{title}</h1>
        {aside}
      </header>
      {lead && <p className="mb-4 max-w-prose text-muted">{lead}</p>}
      {children}
    </main>
  )
}

/** A heading above a group of things on a page. */
export const Head = ({ children, className = '' }: { children: ReactNode; className?: string }) => <h2 className={`mt-7 mb-2.5 font-display text-xl leading-tight ${className}`}>{children}</h2>

export function Dialog(props: { open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const { open, title, onClose, children, wide } = props
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const el = ref.current!
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => (e.preventDefault(), onClose())}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.stopPropagation()}
      className={`ep-sheet m-auto w-[calc(100%-2rem)] rounded-2xl bg-panel p-0 text-ink ${wide ? 'max-w-xl' : 'max-w-sm'}`}
    >
      {open && (
        <div className="p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <h2 id={id} className="font-display text-2xl leading-tight font-semibold">
              {title}
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-raised hover:text-ink"
            >
              <X size={22} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}

export function Toggle(props: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const { label, hint, checked, onChange } = props
  return (
    <label className="flex min-h-14 items-center justify-between gap-4 py-2">
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-gold peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold-lit after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-ground"
      />
    </label>
  )
}

/** A row of choices where exactly one is picked. */
export function Choices<T extends string>(props: {
  label: string
  value: T
  options: { value: T; label: ReactNode }[]
  /** Pictures above the words. */
  tall?: boolean
  onChange: (v: T) => void
}) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-muted">{props.label}</legend>
      <div
        className={`ep-seg grid gap-1 rounded-xl p-1 ${
          // Four words do not fit side by side on a small phone.
          props.options.length === 4 ? 'grid-cols-2 min-[400px]:grid-cols-4' : 'auto-cols-fr grid-flow-col'
        }`}
      >
        {props.options.map((o) => (
          <label
            key={o.value}
            className={`flex min-h-11 items-center justify-center rounded-lg px-1.5 ${props.tall ? 'flex-col gap-1.5 py-2.5 text-sm' : 'gap-2'} text-center leading-tight font-semibold has-focus-visible:outline-3 has-focus-visible:outline-gold-lit`}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={props.value === o.value}
              onChange={() => props.onChange(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export const field =
  'w-full min-h-11 rounded-xl border border-line bg-ground px-3 text-ink placeholder:text-muted/70 focus-visible:outline-3 focus-visible:outline-gold-lit'

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path
        fill="var(--color-gold)"
        d="M50 4 C54 16 76 24 76 46 A26 24 0 0 1 61 67 C62 75 74 77 77 84 Q82 84 82 90 V96 H18 V90 Q18 84 23 84 C26 77 38 75 39 67 A26 24 0 0 1 24 46 C24 24 46 16 50 4 Z"
      />
      <path fill="none" stroke="#fff3c4" strokeWidth="6" strokeLinecap="round" d="M36 46 C36 39 40 35 44 31" />
    </svg>
  )
}
