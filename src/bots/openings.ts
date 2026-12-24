import { Chess } from 'chess.js'
import type { Color } from '../core/types'

export interface Opening {
  id: string
  name: string
  /** The side that chooses this opening. */
  side: Color
  /** Main lines in standard notation, both sides' moves. */
  lines: string[]
}

export const OPENINGS: Opening[] = [
  { id: 'italian', name: 'Italian Game', side: 'w', lines: [
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 a4',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3',
  ] },
  { id: 'evans', name: 'Evans Gambit', side: 'w', lines: [
    'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Be7 d4 Na5 Be2',
  ] },
  { id: 'ruy-lopez', name: 'Ruy Lopez', side: 'w', lines: [
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3',
    'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+',
  ] },
  { id: 'scotch', name: 'Scotch Game', side: 'w', lines: [
    'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2',
    'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Bc4',
  ] },
  { id: 'vienna', name: 'Vienna Game', side: 'w', lines: [
    'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7 d4 O-O Bd3',
    'e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Bc5 Nf3 d6',
  ] },
  { id: 'kings-gambit', name: "King's Gambit", side: 'w', lines: [
    'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5 Nf6 Bc4 d5 exd5',
    'e4 e5 f4 d5 exd5 exf4 Nf3 Nf6 Bc4 Nxd5 O-O',
    'e4 e5 f4 Bc5 Nf3 d6 c3 Nf6 d4 exd4 cxd4',
  ] },
  { id: 'danish', name: 'Danish Gambit', side: 'w', lines: [
    'e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2 d5 Bxd5 Nf6 Bxf7+ Kxf7 Qxd8 Bb4+',
    'e4 e5 d4 exd4 c3 d5 exd5 Qxd5 cxd4 Nc6 Nf3 Bg4 Nc3',
  ] },
  { id: 'smith-morra', name: 'Smith-Morra Gambit', side: 'w', lines: [
    'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O Nf6 Qe2',
    'e4 c5 d4 cxd4 c3 Nf6 e5 Nd5 Nf3 Nc6 Bc4 Nb6 Bb3',
  ] },
  { id: 'london', name: 'London System', side: 'w', lines: [
    'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3',
    'd4 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nd2 d5 Ngf3 Bd6 Bg3',
    'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3',
  ] },
  { id: 'queens-gambit', name: "Queen's Gambit", side: 'w', lines: [
    'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6',
    'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6 dxc5',
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O',
  ] },
  { id: 'catalan', name: 'Catalan', side: 'w', lines: [
    'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2 a6 a4',
    'd4 d5 c4 e6 g3 Nf6 Bg2 dxc4 Nf3 a6 O-O Nc6 e3',
  ] },
  { id: 'english', name: 'English Opening', side: 'w', lines: [
    'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6 O-O Be7',
    'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 e6 O-O Nge7 d3',
    'c4 Nf6 Nc3 e5 g3 Bb4 Bg2 O-O Nf3 Re8 O-O',
  ] },
  { id: 'reti', name: 'Réti Opening', side: 'w', lines: [
    'Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 d3 O-O Nbd2 c5 e4',
    'Nf3 d5 c4 e6 g3 Nf6 Bg2 Be7 O-O O-O b3',
  ] },
  { id: 'sicilian-najdorf', name: 'Sicilian Najdorf', side: 'b', lines: [
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7',
    'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6',
  ] },
  { id: 'sicilian-dragon', name: 'Sicilian Dragon', side: 'b', lines: [
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be2 Bg7 O-O O-O Be3 Nc6',
    'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6',
  ] },
  { id: 'french', name: 'French Defence', side: 'b', lines: [
    'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O',
    'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 Nh6',
    'e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O',
    'e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7 Bd3 c5 c3 Nc6 Ne2 cxd4 cxd4 f6',
  ] },
  { id: 'caro-kann', name: 'Caro-Kann Defence', side: 'b', lines: [
    'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7',
    'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 Nd7',
    'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4',
  ] },
  { id: 'scandinavian', name: 'Scandinavian Defence', side: 'b', lines: [
    'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6',
    'e4 d5 exd5 Qxd5 Nf3 Nf6 d4 Bg4 Be2 e6',
    'e4 d5 e5 Bf5 d4 e6',
  ] },
  { id: 'two-knights', name: 'Two Knights Defence', side: 'b', lines: [
    'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Be2 h6',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6',
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O',
  ] },
  { id: 'petrov', name: 'Petrov Defence', side: 'b', lines: [
    'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Bd6 O-O O-O',
    'e4 e5 Nf3 Nf6 d4 Nxe4 Bd3 d5 Nxe5 Nd7 Nxd7 Bxd7 O-O Bd6',
  ] },
  { id: 'philidor', name: 'Philidor Defence', side: 'b', lines: [
    'e4 e5 Nf3 d6 d4 exd4 Nxd4 Nf6 Nc3 Be7 Be2 O-O O-O Re8',
    'e4 e5 Nf3 d6 Bc4 Be7 O-O Nf6 d3 O-O',
  ] },
  { id: 'pirc', name: 'Pirc Defence', side: 'b', lines: [
    'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O c6',
    'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 O-O Bd3 Na6',
  ] },
  { id: 'kings-indian', name: "King's Indian Defence", side: 'b', lines: [
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7',
    'd4 Nf6 Nf3 g6 c4 Bg7 g3 O-O Bg2 d6 O-O Nbd7',
    'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6',
  ] },
  { id: 'nimzo-indian', name: 'Nimzo-Indian Defence', side: 'b', lines: [
    'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6',
    'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 d5',
    'd4 Nf6 c4 e6 Nf3 b6 g3 Ba6 b3 Bb4+ Bd2 Be7',
  ] },
  { id: 'qgd', name: "Queen's Gambit Declined", side: 'b', lines: [
    'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6',
    'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3 Nbd7',
    'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6',
  ] },
  { id: 'slav', name: 'Slav Defence', side: 'b', lines: [
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O',
    'd4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Nf3 Nc6 Bf4 Bf5',
    'd4 d5 c4 c6 Nf3 Nf6 e3 Bf5 Nc3 e6',
  ] },
  { id: 'dutch', name: 'Dutch Defence', side: 'b', lines: [
    'd4 f5 g3 Nf6 Bg2 e6 Nf3 Be7 O-O O-O c4 d6',
    'd4 f5 c4 Nf6 Nc3 g6 Nf3 Bg7 g3 O-O Bg2 d6',
  ] },
  { id: 'grunfeld', name: 'Grünfeld Defence', side: 'b', lines: [
    'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Rb1 O-O',
    'd4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3 dxc4 Qxc4 O-O e4 a6',
  ] },
]

export const openingById = (id: string) => OPENINGS.find((o) => o.id === id)

/** Positions are compared without move counters, so different move orders still match. */
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ')

const books = new Map<string, Map<string, string[]>>()

/** For one opening: every position where its side is to move, and what it plays there. */
function bookOf(o: Opening): Map<string, string[]> {
  let book = books.get(o.id)
  if (book) return book
  book = new Map()
  for (const line of o.lines) {
    const chess = new Chess()
    for (const san of line.split(' ')) {
      const m = chess.move(san)
      if (m.color !== o.side) continue
      const uci = m.from + m.to + (m.promotion ?? '')
      const list = book.get(key(m.before)) ?? []
      list.push(uci)
      book.set(key(m.before), list)
    }
  }
  books.set(o.id, book)
  return book
}

/** How many plies of theory a player of this rating remembers. */
export const memory = (elo: number) => 3 + Math.floor(elo / 180)

/** The move one of the bot's favourite openings plays here, or null when it is on its own. */
export function bookMove(openings: string[], fen: string, ply: number, elo: number, rng: () => number): string | null {
  if (ply >= memory(elo)) return null
  const side = fen.split(' ')[1]
  const options = openings
    .map(openingById)
    .filter((o) => o?.side === side)
    .map((o) => bookOf(o!).get(key(fen)))
    .filter((m) => m !== undefined)
  if (!options.length) return null
  const moves = options[Math.floor(rng() * options.length)]
  return moves[Math.floor(rng() * moves.length)]
}
