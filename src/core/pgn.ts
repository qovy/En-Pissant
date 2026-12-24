import { Chess, DEFAULT_POSITION } from 'chess.js'
import type { GameState } from './game'
import { checkFen, type GameResult } from './rules'
import type { Color } from './types'

const TERMINATION: Record<GameResult['reason'], string> = {
  checkmate: 'Checkmate',
  stalemate: 'Stalemate',
  repetition: 'Threefold repetition',
  'fifty-moves': 'Fifty-move rule',
  'insufficient-material': 'Insufficient material',
  timeout: 'Time forfeit',
  'timeout-vs-insufficient': 'Time ran out, but the opponent could not checkmate',
  resignation: 'Resignation',
  agreement: 'Draw agreed',
}

export const resultCode = (r: GameResult | null) =>
  !r ? '*' : r.winner === 'w' ? '1-0' : r.winner === 'b' ? '0-1' : '1/2-1/2'

const clk = (ms: number) => {
  const s = Math.floor(ms / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `[%clk ${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}]`
}

// chess.js does not escape tag values, so swap the characters that would break the file.
const tagText = (v: string) => v.replace(/[\r\n]+/g, ' ').replace(/"/g, "'").replace(/\\/g, '/')

export function exportPgn({ config, plies, result }: GameState): string {
  const chess = new Chess(config.startFen)
  const d = new Date(config.startedAt)
  const pad = (n: number) => String(n).padStart(2, '0')
  const tc = config.timeControl
  const tags: [string, string][] = [
    ['Event', 'Casual game'],
    ['Site', 'En Pissant'],
    ['Date', `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`],
    ['Round', '-'],
    ['White', config.players.w.name],
    ['Black', config.players.b.name],
    ['Result', resultCode(result)],
    ...(['w', 'b'] as const).flatMap((c): [string, string][] => {
      const bot = config.players[c].bot
      return bot ? [[c === 'w' ? 'WhiteElo' : 'BlackElo', String(bot.elo)]] : []
    }),
    ['TimeControl', tc ? `${tc.baseSec}${tc.incSec ? `+${tc.incSec}` : ''}` : '-'],
  ]
  if (result) tags.push(['Termination', TERMINATION[result.reason]])
  for (const [k, v] of tags) chess.setHeader(k, tagText(v))
  for (const p of plies) {
    chess.move({ from: p.from, to: p.to, promotion: p.promotion })
    if (p.clock) chess.setComment(clk(p.clock[p.color]))
  }
  return chess.pgn({ maxWidth: 80 })
}

export interface ImportedMove {
  san: string
  from: string
  to: string
  promotion?: string
}
export interface ImportedGame {
  headers: Record<string, string>
  white: string
  black: string
  result: string
  startFen: string
  moves: ImportedMove[]
}

const known = (s?: string) => (s && s !== '?' ? s : undefined)

/** Splits a file into single games. A tag line that follows moves starts a new game. */
export function splitPgn(text: string): string[] {
  const games: string[] = []
  let cur: string[] = []
  let sawMoves = false
  let inComment = false
  for (const line of text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')) {
    const isTag = !inComment && /^\s*\[\s*[A-Za-z0-9_]+\s+"/.test(line)
    if (isTag && sawMoves) {
      games.push(cur.join('\n'))
      cur = []
      sawMoves = false
    }
    if (!isTag) {
      if (line.trim()) sawMoves = true
      for (const ch of line) {
        if (ch === '{') inComment = true
        else if (ch === '}') inComment = false
        else if (ch === ';' && !inComment) break
      }
    }
    cur.push(line)
  }
  games.push(cur.join('\n'))
  return games.map((g) => g.trim()).filter(Boolean)
}

/** Reads one game. Throws an Error with a message meant for the player. */
export function importPgn(text: string): ImportedGame {
  const chess = new Chess()
  const variant = /\[\s*Variant\s+"([^"]*)"/i.exec(text)?.[1]
  if (variant && !/^(standard|chess|normal|from position)$/i.test(variant.trim()))
    throw new Error(`This game is ${variant}. Only standard chess games can be opened.`)
  const fenTag = /\[\s*FEN\s+"([^"]*)"/i.exec(text)?.[1]
  if (fenTag) {
    const check = checkFen(fenTag)
    if (!check.ok) throw new Error(check.error)
  }
  try {
    chess.loadPgn(text)
  } catch (e) {
    const bad = /Invalid move in PGN: (.+)$/.exec(e instanceof Error ? e.message : '')?.[1]
    throw new Error(bad ? `The move "${bad}" is not legal in this game.` : 'This text could not be read as a PGN game.')
  }
  const headers = chess.getHeaders()
  const moves = chess.history({ verbose: true })
  if (!moves.length && !fenTag) throw new Error('No moves were found in this PGN.')
  return {
    headers,
    white: known(headers.White) ?? 'White',
    black: known(headers.Black) ?? 'Black',
    result: headers.Result ?? '*',
    startFen: moves[0]?.before ?? chess.fen() ?? DEFAULT_POSITION,
    moves: moves.map((m) => ({ san: m.san, from: m.from, to: m.to, promotion: m.promotion })),
  }
}

export const looksLikeFen = (t: string) => /^\s*[pnbrqkPNBRQK1-8]+(\/[pnbrqkPNBRQK1-8]+){7}(\s|$)/.test(t)

export function resultText(r: GameResult): { title: string; detail: string } {
  const side = (c: Color) => (c === 'w' ? 'White' : 'Black')
  const title = r.winner ? `${side(r.winner)} wins` : 'Draw'
  const loser = r.winner && side(r.winner === 'w' ? 'b' : 'w')
  const detail: Record<GameResult['reason'], string> = {
    checkmate: 'by checkmate',
    stalemate: 'by stalemate: no legal moves, but no check',
    repetition: 'the same position came up three times',
    'fifty-moves': '50 moves each without a capture or pawn move',
    'insufficient-material': 'neither side has enough pieces left to checkmate',
    timeout: `${loser} ran out of time`,
    'timeout-vs-insufficient': 'time ran out, but the other side could not checkmate',
    resignation: `${loser} resigned`,
    agreement: 'both sides agreed',
  }
  return { title, detail: detail[r.reason] }
}
