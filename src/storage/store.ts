import { useSyncExternalStore } from 'react'
import { load, save } from './local'

/** Something kept on this device that the screens follow. `read` turns whatever was saved into something usable. */
export function makeStore<T>(key: string, read: (raw: unknown) => T) {
  let current = read(load(key))
  const listeners = new Set<() => void>()
  const get = () => current
  return {
    get,
    update(change: (now: T) => T) {
      current = change(current)
      save(key, current)
      listeners.forEach((fn) => fn())
    },
    use: () =>
      useSyncExternalStore((fn) => {
        listeners.add(fn)
        return () => listeners.delete(fn)
      }, get),
  }
}
