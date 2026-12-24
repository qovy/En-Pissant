/** null means untimed. */
export type TimeControl = { baseSec: number; incSec: number } | null

export type Speed = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'untimed'

export const PRESETS: { speed: Exclude<Speed, 'untimed'>; label: string; options: [number, number][] }[] = [
  { speed: 'bullet', label: 'Bullet', options: [[60, 0], [60, 1], [120, 1]] },
  { speed: 'blitz', label: 'Blitz', options: [[180, 0], [180, 2], [300, 0]] },
  { speed: 'rapid', label: 'Rapid', options: [[600, 0], [600, 5], [900, 10]] },
  { speed: 'classical', label: 'Classical', options: [[1800, 0], [1800, 20], [3600, 30]] },
]

export const LIMITS = { minBase: 10, maxBase: 180 * 60, maxInc: 180 }

/** Grouped by how long a 40-move game would take. */
export function speedOf(tc: TimeControl): Speed {
  if (!tc) return 'untimed'
  const estimate = tc.baseSec + 40 * tc.incSec
  if (estimate < 180) return 'bullet'
  if (estimate < 600) return 'blitz'
  if (estimate < 1800) return 'rapid'
  return 'classical'
}

export function describe(tc: TimeControl): string {
  if (!tc) return 'No clock'
  const { baseSec, incSec } = tc
  const base = baseSec % 60 === 0 ? `${baseSec / 60}` : baseSec < 60 ? `${baseSec}s` : `${+(baseSec / 60).toFixed(2)}`
  if (incSec) return `${base} + ${incSec}`
  return baseSec % 60 === 0 || baseSec > 60 ? `${base} min` : `${baseSec} sec`
}
