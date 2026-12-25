import { useSyncExternalStore } from 'react'

const PAGES = ['home', 'you', 'play', 'bots', 'bot-editor', 'puzzles', 'learn', 'import', 'replay', 'review', 'report', 'mistakes', 'analysis', 'style', 'settings', 'credits'] as const
export type Page = (typeof PAGES)[number]

/** Addresses look like /#/settings, so the app works on any host with no server setup. */
export const go = (page: Page, detail?: string) => {
  location.hash = `/${page}${detail ? `/${encodeURIComponent(detail)}` : ''}`
}

/** The page, and an optional detail after it, such as which bot to edit. */
export function useRoute(): { page: Page; detail: string | null } {
  const hash = useSyncExternalStore((fn) => {
    addEventListener('hashchange', fn)
    return () => removeEventListener('hashchange', fn)
  }, () => location.hash)
  const [name, detail] = hash.replace(/^#\/?/, '').split('/')
  let text: string | null = null
  try {
    text = detail ? decodeURIComponent(detail) : null
  } catch {
    // A mangled address. Treat it as having no detail.
  }
  return { page: PAGES.includes(name as Page) ? (name as Page) : 'home', detail: text }
}

/** Scrolls the current screen back to its start. */
export const toTop = () => void document.getElementById('page')?.scrollTo(0, 0)
