import embedded from 'virtual:puzzles'
import type { Puzzle } from './attempt'

export interface PuzzleIndex {
  version: string
  total: number
  themes: string[]
  /** Puzzles come in files of a few hundred, each covering 100 rating points. */
  chunks: { file: string; from: number; count: number; themes: number[] }[]
}

export const BAND = 100

export function parseChunk(text: string, themes: string[]): Puzzle[] {
  return text
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [id, fen, moves, rating, tags] = line.split('|')
      return { id, fen: `${fen} 0 1`, moves: moves.split(' '), rating: Number(rating), themes: tags ? tags.split(',').map((t) => themes[Number(t)]) : [] }
    })
}

/** Where the puzzle files come from: the website, or the app itself in the single-file version. */
export interface Files {
  index(): Promise<PuzzleIndex>
  read(file: string): Promise<string>
  /** Makes sure a file is on the device. False when there is nowhere to keep it. */
  keep(file: string): Promise<boolean>
}

const cacheName = (version: string) => `enpissant-puzzles-${version}`

/** Files next to the app, each kept on the device once it has been read. */
export function webFiles(base = 'puzzles/'): Files {
  let store: Promise<Cache | null> | null = null
  let version = ''
  // The version in the address keeps a browser from mixing an old file with a new list.
  const url = (file: string) => new URL(`${base}${file}${file === 'index.json' ? '' : `?v=${version}`}`, document.baseURI).href
  const open = async (name: string) => {
    try {
      return await caches.open(name)
    } catch {
      // Private windows and plain http have no such storage. Everything still works online.
      return null
    }
  }
  const get = async (file: string, cache: Cache | null) => {
    const res = await fetch(url(file), file === 'index.json' ? { cache: 'no-cache' } : undefined)
    // Some hosts answer a missing file with the app's own page.
    if (!res.ok || res.headers.get('content-type')?.includes('text/html')) throw new Error(`Missing puzzle file ${file}`)
    await cache?.put(url(file), res.clone()).catch(() => {})
    return res
  }
  return {
    async index() {
      const list = await open('enpissant-puzzles-index')
      const kept = await list?.match(url('index.json'))
      let res: Response
      try {
        // Asking a network that is known to be gone only fills the console with errors.
        res = kept && !navigator.onLine ? kept : await get('index.json', list)
      } catch (e) {
        if (!kept) throw e
        res = kept
      }
      const index = (await res.json()) as PuzzleIndex
      version = index.version
      store = open(cacheName(index.version))
      void (async () => {
        for (const k of await caches.keys())
          if (k.startsWith('enpissant-puzzles-') && k !== cacheName(index.version) && k !== 'enpissant-puzzles-index') await caches.delete(k)
      })().catch(() => {})
      return index
    },
    async read(file) {
      const cache = await store
      const kept = await cache?.match(url(file))
      return (kept ?? (await get(file, cache ?? null))).text()
    },
    async keep(file) {
      const cache = await store
      if (!cache) return false
      if (!(await cache.match(url(file)))) await get(file, cache)
      // Saving can fail quietly when the device is full.
      return !!(await cache.match(url(file)))
    },
  }
}

/** The single-file version carries all puzzles, squeezed, as text. */
function ownFiles(packed: string): Files {
  const all = (async () => {
    const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0))
    const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
    return JSON.parse(text) as { index: PuzzleIndex; files: Record<string, string> }
  })()
  return { index: async () => (await all).index, read: async (file) => (await all).files[file], keep: async () => true }
}

export interface Wish {
  rating: number
  theme?: string | null
  /** Ids of puzzles seen before. */
  avoid?: { has(id: string): boolean }
}

export class PuzzleSource {
  private listing: Promise<PuzzleIndex> | null = null
  private parsed = new Map<string, Promise<Puzzle[]>>()

  constructor(private files: () => Files, private rng: () => number = Math.random) {}
  private reader: Files | null = null
  private get from() {
    return (this.reader ??= this.files())
  }

  index(): Promise<PuzzleIndex> {
    this.listing ??= this.from.index()
    // A failure is not remembered, so trying again can work.
    this.listing.catch(() => (this.listing = null))
    return this.listing
  }

  private async chunk(file: string): Promise<Puzzle[]> {
    const { themes } = await this.index()
    let list = this.parsed.get(file)
    if (!list) {
      list = this.from.read(file).then((t) => parseChunk(t, themes))
      this.parsed.set(file, list)
      list.catch(() => this.parsed.delete(file))
      if (this.parsed.size > 24) this.parsed.delete(this.parsed.keys().next().value!)
    }
    return list
  }

  /** A puzzle close to the wanted rating. Null when nothing with this theme is left unseen. */
  async pick({ rating, theme, avoid }: Wish): Promise<Puzzle | null> {
    const index = await this.index()
    const t = theme ? index.themes.indexOf(theme) : -1
    if (theme && t < 0) return null
    const chunks = index.chunks
      .filter((c) => !theme || c.themes[t] > 0)
      .map((c) => ({ c, far: Math.abs(c.from + BAND / 2 - rating), luck: this.rng() }))
      // Nearest first. Files of the same band come in random order.
      .sort((a, b) => a.far - b.far || a.luck - b.luck)
    let failure: unknown = null
    let best: Puzzle | null = null
    let bestFar = Infinity
    for (const { c, far } of chunks) {
      if (best && far - BAND / 2 > bestFar) break
      let list: Puzzle[]
      try {
        list = await this.chunk(c.file)
      } catch (e) {
        // Offline, perhaps. Another file may be on the device already.
        failure = e
        continue
      }
      const fits = list.filter((p) => (!theme || p.themes.includes(theme)) && !avoid?.has(p.id))
      if (!fits.length) continue
      // Any of the close ones will do, so two players of the same strength see different puzzles.
      const near = fits.filter((p) => Math.abs(p.rating - rating) <= 60)
      if (near.length) return near[Math.floor(this.rng() * near.length)]
      for (const p of fits) {
        const d = Math.abs(p.rating - rating)
        if (d < bestFar) [best, bestFar] = [p, d]
      }
    }
    if (!best && failure) throw failure
    return best
  }

  /** The same puzzle for everyone on a given day, of medium difficulty. */
  async daily(day: string): Promise<Puzzle> {
    const { chunks } = await this.index()
    const medium = chunks.filter((c) => c.from >= 1200 && c.from < 1700)
    let h = 2166136261
    for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
    h = (h ^ (h >>> 15)) >>> 0
    const c = medium[h % medium.length]
    return (await this.chunk(c.file))[Math.floor(h / medium.length) % c.count]
  }

  /** Puts every file on the device, so all puzzles work offline afterwards. */
  async keepAll(onProgress: (share: number) => void): Promise<void> {
    const { chunks } = await this.index()
    for (const [i, c] of chunks.entries()) {
      if (!(await this.from.keep(c.file))) return
      onProgress((i + 1) / chunks.length)
    }
  }
}

export const puzzles = new PuzzleSource(() => (embedded ? ownFiles(embedded) : webFiles()))
export const puzzlesInside = !!embedded
