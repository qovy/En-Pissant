import {
  BookOpen, Bot, CalendarDays, ChessKing, ChessPawn, ClipboardList, Compass, Flame, GraduationCap, Heart, House, LineChart, MapPin, Medal, Palette, Puzzle, RotateCcw,
  Search, Settings2, Swords, Target, Timer, UserRound, Zap, type LucideIcon,
} from 'lucide-react'

/** One fine line icon for each thing there is to do. */
const ICONS = {
  home: House, play: ChessPawn, bots: Bot, puzzle: Puzzle, learn: GraduationCap, games: ClipboardList, you: UserRound, style: Palette, settings: Settings2,
  daily: CalendarDays, rush3: Timer, rush5: Zap, timer: Timer, survival: Heart, battle: Swords, again: RotateCcw, mistakes: Target,
  openings: BookOpen, explorer: Compass, endgames: ChessKing, coordinates: MapPin, report: LineChart, analysis: Search, medals: Medal, flame: Flame,
} satisfies Record<string, LucideIcon>

export type ArtName = keyof typeof ICONS

/** The icon on a quiet tile, or with `plain` just the icon. */
export function Art({ name, plain = false, className = '' }: { name: ArtName; plain?: boolean; className?: string }) {
  const Icon = ICONS[name]
  if (plain) return <Icon strokeWidth={1.75} aria-hidden="true" className={`shrink-0 ${className}`} />
  return (
    <span aria-hidden="true" className={`ep-art grid shrink-0 place-items-center rounded-lg ${className}`}>
      <Icon strokeWidth={1.75} className="size-[54%]" />
    </span>
  )
}
