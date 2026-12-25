import { useSyncExternalStore } from 'react'

/** The same rule as the `wide:` styles in index.css: board and panel side by side. */
const query = matchMedia('(min-width: 1024px), (min-width: 560px) and (max-height: 520px) and (orientation: landscape)')

export const useWide = () =>
  useSyncExternalStore(
    (fn) => {
      query.addEventListener('change', fn)
      return () => query.removeEventListener('change', fn)
    },
    () => query.matches,
  )
