import { Blocks, Check, Grid2x2, Palette, Play, Settings2, Sparkles, Swords, Trophy, Undo2, Wand2, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Board } from '../board/Board'
import { DEFAULT_POSITION } from '../core/rules'
import type { Square } from '../core/types'
import { canUndo, undoLook, useLook } from '../look/look'
import { go } from '../router'
import { PanelHead } from '../ui/ui'
import { playSound } from '../sound/sound'
import { useSettings } from '../storage/settings'
import { BoardTab } from './BoardTab'
import { EffectsTab } from './EffectsTab'
import { LayoutTab } from './LayoutTab'
import { PiecesTab } from './PiecesTab'
import { StylesTab } from './StylesTab'
import { ThemeTab } from './ThemeTab'

const TABS: { id: string; label: string; Icon: LucideIcon; Tab: () => ReactNode }[] = [
  { id: 'styles', label: 'Styles', Icon: Wand2, Tab: StylesTab },
  { id: 'pieces', label: 'Pieces', Icon: Blocks, Tab: PiecesTab },
  { id: 'board', label: 'Board', Icon: Grid2x2, Tab: BoardTab },
  { id: 'colours', label: 'Colours', Icon: Palette, Tab: ThemeTab },
  { id: 'effects', label: 'Effects', Icon: Sparkles, Tab: EffectsTab },
  { id: 'layout', label: 'Layout', Icon: Settings2, Tab: LayoutTab },
]

type Shot = { fen: string; last: { from: Square; to: Square } | null }
const REST: Shot = { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', last: { from: 'g8', to: 'f6' } }
const DEMOS: Record<'move' | 'capture' | 'mate', [Shot, Shot]> = {
  move: [{ fen: DEFAULT_POSITION, last: null }, { fen: 'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq - 1 1', last: { from: 'g1', to: 'f3' } }],
  capture: [REST, { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4Q3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4', last: { from: 'h5', to: 'e5' } }],
  mate: [REST, { fen: 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4', last: { from: 'h5', to: 'f7' } }],
}

/** Every change shows at once, on this board and in the whole app. */
export function StylePage({ tab }: { tab: string | null }) {
  const now = TABS.find((t) => t.id === tab) ?? TABS[0]
  const [shot, setShot] = useState(REST)
  const [busy, setBusy] = useState(false)
  // Redraws when the look changes, so Undo knows whether there is something to take back.
  useLook()
  const { reduceMotion } = useSettings()

  const demo = (kind: keyof typeof DEMOS) => {
    const [from, to] = DEMOS[kind]
    setBusy(true)
    setShot({ ...from, last: null })
    setTimeout(() => {
      setShot(to)
      setBusy(false)
      playSound(kind === 'mate' ? 'end' : kind)
    }, 420)
  }

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col wide:h-full wide:flex-row wide:in-data-[panel=left]:flex-row-reverse wide:justify-center wide:gap-6 wide:px-6 wide:py-4 short:gap-3 short:px-3 short:py-1">
      <div className="px-4 wide:hidden">
        <PanelHead back="Back to Home" onBack={() => go('home')} title="Style" />
      </div>
      <div className="sticky top-0 z-20 w-full bg-ground pb-2 max-wide:shadow-[0_6px_10px_-6px_rgb(0_0_0/0.5)] [--board-max:min(100vw,calc(var(--room)*0.4))] wide:static wide:w-auto wide:flex-[0_1_calc(var(--room)-8.5rem)] wide:bg-transparent wide:pb-0 wide:[--board-max:calc(var(--room)-8.5rem)] short:flex-[0_1_calc(var(--room)-7rem)] short:[--board-max:calc(var(--room)-7rem)]">
        <div className="board-box">
          <Board fen={shot.fen} orientation="w" lastMove={shot.last} />
        </div>
        <div className="mx-auto mt-2 grid max-w-md grid-cols-4 gap-1.5 px-3">
          {(
            [
              ['move', 'Move', Play],
              ['capture', 'Capture', Swords],
              ['mate', 'Mate', Trophy],
            ] as const
          ).map(([kind, label, Icon]) => (
            <button key={kind} type="button" disabled={busy} onClick={() => demo(kind)} className={small} aria-label={`Show a ${label.toLowerCase()}`}>
              <Icon size={16} className="max-[359px]:hidden short:hidden" /> {label}
            </button>
          ))}
          <button type="button" disabled={!canUndo()} onClick={undoLook} className={small}>
            <Undo2 size={16} className="max-[359px]:hidden short:hidden" /> Undo
          </button>
        </div>
        {reduceMotion && now.id === 'effects' && <p className="px-3 pt-2 text-center text-sm text-muted">“Reduce motion” is on in the settings, so nothing moves or flies about.</p>}
      </div>
      <aside className="flex min-h-0 w-full flex-col wide:w-[27rem] wide:shrink-0 wide:rounded-2xl wide:border wide:border-line/60 wide:bg-panel wide:shadow-[inset_0_1px_0_rgb(255_255_255/0.045),0_14px_28px_-18px_rgb(0_0_0/0.5)] short:min-w-72 short:shrink">
        <nav aria-label="Style" className="grid shrink-0 grid-cols-6 gap-1 p-2">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={id === now.id ? 'page' : undefined}
              onClick={() => go('style', id)}
              className="flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-xl text-[12px] font-medium text-muted hover:bg-raised hover:text-ink aria-[current]:bg-raised aria-[current]:text-gold"
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </nav>
        <div key={now.id} className="space-y-5 p-3 pb-10 wide:min-h-0 wide:flex-1 wide:overflow-y-auto wide:p-4" data-testid={`tab-${now.id}`}>
          <h2 className="sr-only">{now.label}</h2>
          <now.Tab />
        </div>
      </aside>
    </div>
  )
}
const small = 'flex min-h-11 items-center justify-center gap-1 rounded-xl bg-raised px-1 text-sm font-medium hover:bg-line disabled:opacity-45'

/* ---------- Parts the tabs share ---------- */

export function Part({ title, children, hint }: { title: string; children: ReactNode; hint?: string }) {
  return (
    <section>
      <h2 className="mb-2 font-display text-lg font-semibold">{title}</h2>
      {hint && <p className="-mt-1 mb-2 text-sm text-muted">{hint}</p>}
      {children}
    </section>
  )
}

/** One thing to pick, with a picture of it. */
export function Tile(props: { name: string; picked: boolean; onPick: () => void; children: ReactNode; more?: ReactNode }) {
  const { name, picked, onPick, children, more } = props
  return (
    <div className="relative">
      <button
        type="button"
        aria-pressed={picked}
        onClick={onPick}
        className="block w-full overflow-hidden rounded-xl border-2 border-transparent bg-raised text-left hover:border-line aria-pressed:border-gold wide:bg-ground/60"
      >
        {children}
        <span className="flex min-h-9 items-center gap-1 px-2 py-1 text-sm leading-tight font-medium">
          {picked && <Check size={15} className="shrink-0 text-gold" />}
          <span className="min-w-0 truncate">{name}</span>
        </span>
      </button>
      {more}
    </div>
  )
}

export function Slider(props: { label: string; value: number; min: number; max: number; step?: number; show?: (v: number) => string; onChange: (v: number) => void; onDone?: () => void }) {
  const { label, value, min, max, step = 1, show = (v) => `${v}%`, onChange, onDone } = props
  return (
    <label className="flex min-h-12 items-center gap-3">
      <span className="w-28 shrink-0 font-medium">{label}</span>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} onPointerUp={onDone} onKeyUp={onDone} className="h-11 min-w-0 flex-1 accent-gold" />
      <span className="w-14 shrink-0 text-right text-sm text-muted tabular-nums">{show(value)}</span>
    </label>
  )
}

export function Colour(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-h-12 items-center gap-2.5 rounded-xl bg-raised px-2.5 py-1.5 wide:bg-ground/60">
      <input type="color" value={props.value} onChange={(e) => props.onChange(e.target.value)} className="size-8 shrink-0 cursor-pointer rounded-md border border-line bg-transparent p-0" />
      <span className="text-sm leading-tight font-medium">{props.label}</span>
    </label>
  )
}

/** Many short names, one of them picked. */
export function Chips<T extends string>(props: { label: string; options: Record<T, string>; value: T; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={props.label} className="flex flex-wrap gap-1.5">
      {(Object.entries(props.options) as [T, string][]).map(([id, name]) => (
        <button
          key={id}
          type="button"
          aria-pressed={props.value === id}
          onClick={() => props.onPick(id)}
          className="min-h-11 rounded-xl bg-raised px-3.5 font-medium hover:bg-line ep-pick"
        >
          {name}
        </button>
      ))}
    </div>
  )
}

/** Counts up to `all`, one per frame, so that many pictures do not hold up a slow phone. */
export function useGradual(all: number, first = 2): number {
  const [n, setN] = useState(first)
  useEffect(() => {
    if (n >= all) return
    const t = setTimeout(() => setN(n + 1), 30)
    return () => clearTimeout(t)
  }, [n, all])
  return n
}

/** A button that opens the file picker. */
export function PickFile(props: { accept: string; many?: boolean; onFiles: (f: File[]) => void; children: ReactNode; label?: string; className?: string }) {
  return (
    <label className={props.className ?? 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-raised px-4 text-center font-semibold hover:bg-line has-focus-visible:outline-3 has-focus-visible:outline-gold-lit'}>
      <input
        type="file"
        aria-label={props.label}
        accept={props.accept}
        multiple={props.many}
        className="sr-only"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          // The same file may be picked again later.
          e.target.value = ''
          if (files.length) props.onFiles(files)
        }}
      />
      {props.children}
    </label>
  )
}
