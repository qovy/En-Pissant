import { getImage, imageIds, isPicture } from './images'
import { cleanName, DEFAULT, FIRST, GOLD, GREEN, isOwnId, newId, readLook, type Look } from './look'
import { BOARDS } from './boards'

/** A style as text, small enough for a chat message. Only what differs from the usual look is written down. */
const MARK = 'EP4-'

/** What a code or file of an older version leaves unsaid. */
const before = (v: number): Partial<Look> => (v === 1 ? { ...GOLD, ...FIRST } : v === 2 ? GOLD : v === 3 ? GREEN : {})

const plain = (look: Look, name: string) => {
  const out: Record<string, unknown> = { name }
  for (const k of Object.keys(DEFAULT) as (keyof Look)[]) if (JSON.stringify(look[k]) !== JSON.stringify(DEFAULT[k])) out[k] = look[k]
  return out
}

/** Ids of the uploaded things a style uses. */
export function ownParts(look: Look): string[] {
  const b = typeof look.board === 'string' ? [] : [look.board.photo, look.board.photoLight, look.board.photoDark]
  return [...new Set([look.white, look.black, look.back, ...Object.values(look.mix), ...b].filter(isOwnId))]
}

/** The same style with everything uploaded swapped for something built in. */
function withoutOwn(look: Look): Look {
  const { photo: _, photoLight: _l, photoDark: _d, ...board } = typeof look.board === 'string' ? BOARDS[0] : look.board
  const set = (id: string) => (isOwnId(id) ? 'house' : id)
  return {
    ...look,
    white: set(look.white), black: set(look.black), mix: Object.fromEntries(Object.entries(look.mix).filter(([, id]) => !isOwnId(id))),
    board: typeof look.board === 'string' ? look.board : board,
    back: isOwnId(look.back) ? 'none' : look.back,
  }
}

export function toCode(look: Look, name: string): string {
  const bytes = new TextEncoder().encode(JSON.stringify(plain(withoutOwn(look), name)))
  return MARK + btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export interface Shared {
  name: string
  look: Look
}
/** Reads a code, also when it is wrapped in other text or broken over lines. Null when there is none. */
export function fromCode(text: string): Shared | null {
  const code = /EP([1234])-([A-Za-z0-9_-]{4,20000})/.exec(text.replace(/\s+/g, ''))
  if (!code) return null
  try {
    const bytes = Uint8Array.from(atob(code[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    const raw: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
    // An id of somebody else's upload means nothing here.
    return { name: cleanName((raw as { name?: unknown }).name, 'Shared style'), look: withoutOwn(readLook({ ...before(Number(code[1])), ...raw })) }
  } catch {
    return null
  }
}

/** A style as a file, with its pictures. */
export function toFile(look: Look, name: string, setNames: Record<string, string>): string {
  const images: Record<string, string> = {}
  for (const id of ownParts(look).flatMap(imageIds)) images[id] = getImage(id)!
  return JSON.stringify({ enpissant: 'style', v: 4, ...plain(look, name), images, setNames })
}

export interface FromFile extends Shared {
  images: Record<string, string>
  sets: { id: string; name: string }[]
  pictures: { id: string; name: string; use: 'back' | 'board' }[]
}
/** Everything gets a new id, so a file can never overwrite something already here. */
export function fromFile(text: string): FromFile | null {
  let raw: Record<string, unknown>
  try {
    raw = JSON.parse(text) as Record<string, unknown>
  } catch {
    return null
  }
  if (raw?.enpissant !== 'style') return null
  const look = readLook({ ...before(raw.v === 4 || raw.v === 3 || raw.v === 2 ? raw.v : 1), ...raw })
  const name = cleanName(raw.name, 'Shared style')
  const all = Object.entries(raw.images && typeof raw.images === 'object' ? raw.images : {}).filter(([, v]) => isPicture(v))
  const fresh = new Map<string, string>()
  const swap = (id: string) => {
    if (!isOwnId(id) || !all.some(([k]) => k === id || k.startsWith(`${id}/`))) return id
    if (!fresh.has(id)) fresh.set(id, newId())
    return fresh.get(id)!
  }
  const board = typeof look.board === 'string' ? look.board : { ...look.board }
  if (typeof board !== 'string') for (const k of ['photo', 'photoLight', 'photoDark'] as const) if (board[k]) board[k] = swap(board[k])
  const next: Look = { ...look, white: swap(look.white), black: swap(look.black), mix: Object.fromEntries(Object.entries(look.mix).map(([k, id]) => [k, swap(id)])), board, back: swap(look.back) }
  const images: Record<string, string> = {}
  const sets: FromFile['sets'] = []
  const names = (raw.setNames ?? {}) as Record<string, unknown>
  for (const [old, id] of fresh)
    for (const [k, v] of all) {
      const part = k === old ? '' : k.startsWith(`${old}/`) ? k.slice(old.length) : null
      if (part === null || (part && !/^\/[wb][kqrbnp]$/.test(part))) continue
      images[id + part] = v
      if (part && !sets.some((s) => s.id === id)) sets.push({ id, name: cleanName(names[old], 'Shared pieces') })
    }
  const pictures = [...fresh.values()].filter((id) => images[id]).map((id) => ({ id, name, use: next.back === id ? ('back' as const) : ('board' as const) }))
  return { name, look: next, images, sets, pictures }
}

/** Which piece a file is meant for, judging by its name: "wK.png", "black-knight.svg", "white_queen (1).png". */
export function pieceFromName(file: string): string | null {
  const s = file.toLowerCase().replace(/\.[a-z0-9]+$/, '')
  const word = /(white|black|light|dark)[^a-z]*(king|queen|rook|bishop|knight|pawn)/.exec(s) ?? /(king|queen|rook|bishop|knight|pawn)[^a-z]*(white|black|light|dark)/.exec(s)?.map((x, i, a) => (i === 1 ? a[2] : i === 2 ? a[1] : x))
  if (word) return (/white|light/.test(word[1]) ? 'w' : 'b') + (word[2] === 'knight' ? 'n' : word[2][0])
  const short = /(?:^|[^a-z])([wb])[^a-z]?([kqrbnp])(?:[^a-z]|$)/.exec(s)
  return short ? short[1] + short[2] : null
}
