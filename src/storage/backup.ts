import { allImages, isPicture, loadImages, putImages } from '../look/images'

const PREFIX = 'enpissant:'
/** Everything a player would miss. */
export const KEYS = ['settings', 'career', 'style', 'games', 'digests', 'reviews', 'puzzles', 'learn', 'my-bots', 'new-game', 'game'] as const

export interface Backup {
  savedAt: number
  data: Record<string, string>
  images: Record<string, string>
}

export async function makeBackup(now = Date.now()): Promise<string> {
  await loadImages()
  const data: Record<string, unknown> = {}
  for (const k of KEYS) {
    const raw = localStorage.getItem(PREFIX + k)
    if (raw)
      try {
        data[k] = JSON.parse(raw)
      } catch {
        // Damaged. Nothing worth keeping.
      }
  }
  return JSON.stringify({ enpissant: 'backup', savedAt: now, data, images: allImages() })
}

export function readBackup(text: string): Backup | null {
  try {
    const raw = JSON.parse(text) as { enpissant?: unknown; savedAt?: unknown; data?: Record<string, unknown>; images?: Record<string, unknown> }
    if (raw?.enpissant !== 'backup' || !raw.data || typeof raw.data !== 'object') return null
    const data: Record<string, string> = {}
    for (const k of KEYS) if (Object.hasOwn(raw.data, k) && raw.data[k] !== null) data[k] = JSON.stringify(raw.data[k])
    const images: Record<string, string> = {}
    for (const [id, v] of Object.entries(raw.images ?? {})) if (/^my-[a-z0-9]{1,24}(\/[wb][kqrbnp])?$/.test(id) && isPicture(v)) images[id] = v
    return { savedAt: Number(raw.savedAt) || 0, data, images }
  } catch {
    return null
  }
}

/** Puts a backup in place of what is here. When it does not fit, everything goes back to how it was. The app has to start again afterwards. */
export async function restoreBackup(b: Backup): Promise<boolean> {
  const before = KEYS.map((k) => [k, localStorage.getItem(PREFIX + k)] as const)
  try {
    for (const k of KEYS) localStorage.removeItem(PREFIX + k)
    for (const [k, v] of Object.entries(b.data)) localStorage.setItem(PREFIX + k, v)
  } catch {
    for (const k of KEYS) localStorage.removeItem(PREFIX + k)
    for (const [k, v] of before) if (v !== null) localStorage.setItem(PREFIX + k, v)
    return false
  }
  if (Object.keys(b.images).length) await putImages(b.images)
  return true
}
