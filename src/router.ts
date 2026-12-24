import { useSyncExternalStore } from 'react'

export type Route = 'play' | 'import' | 'replay' | 'settings' | 'credits'
const ROUTES: Route[] = ['play', 'import', 'replay', 'settings', 'credits']

/** Addresses look like /#/settings, so the app works on any host with no server setup. */
const read = (): Route => {
  const name = location.hash.replace(/^#\/?/, '') as Route
  return ROUTES.includes(name) ? name : 'play'
}

export const go = (r: Route) => {
  location.hash = `/${r}`
}

export const useRoute = () =>
  useSyncExternalStore((fn) => {
    addEventListener('hashchange', fn)
    return () => removeEventListener('hashchange', fn)
  }, read)
