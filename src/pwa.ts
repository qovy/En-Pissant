import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

interface InstallEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const state = { install: null as InstallEvent | null, updateReady: false }
let snapshot = { ...state }
const listeners = new Set<() => void>()
const set = (patch: Partial<typeof state>) => {
  snapshot = { ...snapshot, ...patch }
  listeners.forEach((fn) => fn())
}

export const applyUpdate = registerSW({ onNeedRefresh: () => set({ updateReady: true }) })

addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  set({ install: e as InstallEvent })
})
addEventListener('appinstalled', () => set({ install: null }))

export async function install() {
  const e = snapshot.install
  if (!e) return
  await e.prompt()
  await e.userChoice
  // A prompt can only be used once.
  set({ install: null })
}

export const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export const usePwa = () =>
  useSyncExternalStore((fn) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, () => snapshot)
