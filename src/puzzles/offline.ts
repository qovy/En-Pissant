import { useSyncExternalStore } from 'react'
import { puzzles, puzzlesInside } from './source'

/** Share of the puzzles kept on this device, from 0 to 1. */
let kept = puzzlesInside ? 1 : 0
let started = false
const listeners = new Set<() => void>()

/** Quietly saves the puzzles for offline use, unless the person has asked their browser to save data. */
export async function keepPuzzles() {
  const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  if (started || puzzlesInside || saver) return
  started = true
  try {
    await puzzles.keepAll((share) => {
      kept = share
      listeners.forEach((fn) => fn())
    })
  } catch {
    // No connection. The next visit carries on where this one stopped.
    started = false
  }
}

export const useKept = () =>
  useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, () => kept)
