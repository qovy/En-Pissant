import { useSyncExternalStore } from 'react'

/**
 * Uploaded pictures. They are too big for the storage that holds the settings, so they live in the browser's
 * database, with a copy in memory for drawing. Without a database they last until the app is closed.
 */
const memory = new Map<string, string>()
const listeners = new Set<() => void>()
let version = 0
const changed = () => {
  version++
  listeners.forEach((fn) => fn())
}

/** The only form in which a picture is ever accepted: it ends up inside styles. */
export const isPicture = (x: unknown): x is string => typeof x === 'string' && x.length < 6_000_000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(x)

let opened: Promise<IDBDatabase> | null = null
const open = () =>
  (opened ??= new Promise((done, fail) => {
    const r = indexedDB.open('enpissant', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('pictures')
    r.onsuccess = () => done(r.result)
    r.onerror = () => fail(r.error)
    r.onblocked = () => fail(new Error('blocked'))
  }))
async function run(mode: IDBTransactionMode, work: (s: IDBObjectStore) => void): Promise<void> {
  const db = await open()
  return new Promise((done, fail) => {
    const t = db.transaction('pictures', mode)
    work(t.objectStore('pictures'))
    t.oncomplete = () => done()
    t.onerror = t.onabort = () => fail(t.error)
  })
}

export async function loadImages(): Promise<void> {
  try {
    await run('readonly', (s) => {
      s.openCursor().onsuccess = (e) => {
        const c = (e.target as IDBRequest<IDBCursorWithValue | null>).result
        if (!c) return
        if (typeof c.key === 'string' && isPicture(c.value) && !memory.has(c.key)) memory.set(c.key, c.value)
        c.continue()
      }
    })
    changed()
  } catch {
    // Private windows may have no database.
  }
}

export const getImage = (id: string) => memory.get(id)
export const allImages = () => Object.fromEntries(memory)
export const imageIds = (prefix: string) => [...memory.keys()].filter((k) => k === prefix || k.startsWith(`${prefix}/`))

/** Says whether the picture will still be there next time. */
export async function putImages(all: Record<string, string>): Promise<boolean> {
  for (const [id, url] of Object.entries(all)) memory.set(id, url)
  changed()
  try {
    await run('readwrite', (s) => Object.entries(all).forEach(([id, url]) => s.put(url, id)))
    return true
  } catch {
    return false
  }
}
/** Removes a picture, or every picture of a set. */
export async function dropImages(prefix: string) {
  const ids = imageIds(prefix)
  ids.forEach((id) => memory.delete(id))
  changed()
  await run('readwrite', (s) => ids.forEach((id) => s.delete(id))).catch(() => {})
}

export const useImages = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    () => version,
  )

/**
 * Turns any picture file into a small one of a known kind. Drawing it anew also removes everything that is not picture,
 * such as scripts in an SVG or the place a photo was taken.
 */
export async function shrink(file: Blob, shape: 'piece' | 'square' | 'board' | 'back'): Promise<string> {
  if (file.size > 40_000_000) throw new Error('That file is too big. 40 MB is the most.')
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode().catch(() => {
      throw new Error('That file is not a picture this browser can open.')
    })
    // Some drawings have no size of their own.
    const w = img.naturalWidth || 512
    const h = img.naturalHeight || 512
    const canvas = document.createElement('canvas')
    const g = canvas.getContext('2d')!
    g.imageSmoothingQuality = 'high'
    if (shape === 'piece') {
      canvas.width = canvas.height = 256
      const k = Math.min(256 / w, 256 / h)
      g.drawImage(img, (256 - w * k) / 2, (256 - h * k) / 2, w * k, h * k)
      return canvas.toDataURL('image/png')
    }
    const most = { square: 256, board: 1000, back: 1920 }[shape]
    if (shape === 'back') {
      const k = Math.min(1, most / Math.max(w, h))
      canvas.width = Math.max(1, Math.round(w * k))
      canvas.height = Math.max(1, Math.round(h * k))
      g.drawImage(img, 0, 0, canvas.width, canvas.height)
    } else {
      const side = Math.min(w, h)
      canvas.width = canvas.height = most
      g.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, most, most)
    }
    return canvas.toDataURL('image/jpeg', 0.86)
  } finally {
    URL.revokeObjectURL(url)
  }
}
