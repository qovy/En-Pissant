import { BookOpen, CalendarCheck, Crown, Droplet, Feather, Flame, Gem, GraduationCap, HeartPulse, Hourglass, Moon, Mountain, Puzzle, Recycle, Star, Swords, Target, Timer, TrendingUp, Zap, type LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { usePieces } from '../look/paint'
import type { PieceSymbol } from '../core/types'
import type { Medal as Info, Metal } from './medals'

const ICONS: Record<string, LucideIcon> = {
  swords: Swords, star: Star, trending: TrendingUp, flame: Flame, drop: Droplet, moon: Moon, zap: Zap, mountain: Mountain, timer: Timer, hourglass: Hourglass, feather: Feather,
  puzzle: Puzzle, target: Target, heart: HeartPulse, calendar: CalendarCheck, cap: GraduationCap, crown: Crown, book: BookOpen, recycle: Recycle, gem: Gem,
}
const PIECES: Record<string, PieceSymbol> = { pawn: 'p', knight: 'n', queen: 'q' }
/** Light, middle and dark of the metal, then what is engraved in it. */
const METALS: Record<Metal | 'none', [string, string, string, string]> = {
  bronze: ['#f0b98a', '#b8713c', '#6d3a18', '#46230c'],
  silver: ['#ffffff', '#b4bdc9', '#6d7887', '#343c48'],
  gold: ['#fff0b3', '#f0b429', '#9a6206', '#573503'],
  none: ['#4a443d', '#36312b', '#26221e', '#7d7468'],
}

/** A round medal on a ribbon. One not earned yet is only the shape of it. */
export function MedalArt({ medal, earned, className = '' }: { medal: Info; earned: boolean; className?: string }) {
  const id = useId().replace(/:/g, '')
  const piece = usePieces()
  const [light, mid, dark, ink] = METALS[earned ? medal.metal : 'none']
  const Icon = ICONS[medal.icon]
  const sym = PIECES[medal.icon]
  return (
    <span className={`relative block aspect-[5/6] ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 120" className="size-full">
        <defs>
          <linearGradient id={`${id}a`} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="0.5" stopColor={mid} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
          <linearGradient id={`${id}b`} x1="0.85" y1="1" x2="0.15" y2="0">
            <stop offset="0" stopColor={light} />
            <stop offset="0.55" stopColor={mid} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
        </defs>
        <path d="M27 2 H49 L58 40 L38 44 Z" fill={earned ? '#8f2f3c' : '#2b2723'} />
        <path d="M73 2 H51 L42 40 L62 44 Z" fill={earned ? '#c2434f' : '#332e29'} />
        {earned && <path d="M59 2 H65 L55 41 L50 41 Z" fill="#fff" opacity="0.35" />}
        <circle cx="50" cy="74" r="42" fill={`url(#${id}a)`} />
        <circle cx="50" cy="74" r="35" fill={`url(#${id}b)`} />
        <circle cx="50" cy="74" r="32.5" fill={`url(#${id}a)`} />
        {earned && <path d="M22 60 A32 32 0 0 1 60 43 A44 44 0 0 0 22 60 Z" fill="#fff" opacity="0.5" />}
      </svg>
      <span className="absolute grid place-items-center" style={{ left: '29%', top: '44.5%', width: '42%', height: '35%' }}>
        {sym ? <img src={piece('w', sym)} alt="" className={`size-full ${earned ? '' : 'opacity-35 grayscale'}`} /> : <Icon className="size-[88%]" color={ink} strokeWidth={2.4} />}
      </span>
    </span>
  )
}
