import { Chess } from 'chess.js'
import { mateIn } from '../coach/analyst'
import { haul, playUci, type Taken } from '../coach/exchange'
import { haulText, reasons, sentence } from '../coach/reasons'
import { colorName, other, type Color, type Square } from '../core/types'
import { GRADE_INFO, type Eval, type GradedMove } from './grade'

const NAMES: Record<Color, string> = { w: "White's", b: "Black's" }

export interface MoveContext {
  fen: string
  uci: string
  before: Eval
  after: Eval
  graded: GradedMove
  /** What the move before this one captured. */
  taken: Taken | null
}

/** "14. Nxe5" or "14... Nxe5". */
export function numbered(fen: string, san: string): string {
  const p = fen.split(' ')
  return `${p[5]}${p[1] === 'w' ? '.' : '...'} ${san}`
}

/** An engine score for White as people write it: +1.4, -0.3, M5, or -M2 for Black. */
export function evalText(white: number): string {
  const mate = mateIn(white)
  if (mate === 0) return white > 0 ? '1-0' : '0-1'
  if (mate !== null) return `${mate < 0 ? '-' : ''}M${Math.abs(mate)}`
  const p = white / 100
  return Math.abs(p) < 0.05 ? '0.0' : `${p > 0 ? '+' : '-'}${Math.abs(p).toFixed(1)}`
}

/** Says who stands better, in words. */
export function standing(white: number): string {
  const side = white > 0 ? 'White' : 'Black'
  const mate = mateIn(white)
  if (mate !== null) return `${side} has checkmate in ${Math.abs(mate)}`
  const p = Math.abs(white / 100)
  if (p < 0.3) return 'the game is level'
  return `${side} is ${p < 0.95 ? 'slightly' : p < 2 ? 'clearly' : 'much'} better`
}

/** What went wrong with a move. Every claim comes from the engine's lines, played out on the board. */
export function trouble({ fen, uci, before, after }: MoveContext): string {
  const me = fen.split(' ')[1] as Color
  const foe = other(me)
  const chess = new Chess(fen)
  const { captured } = playUci(chess, uci)
  const next = chess.fen()
  const reply = after.lines[0]
  const best = before.lines[0]
  const answer = reply && playUci(new Chess(next), reply.move).san
  const white = (score: number, turn: Color) => (turn === 'w' ? score : -score)
  const against = mateIn(after.score)
  const had = mateIn(before.score)

  if (!reply) return chess.isStalemate() ? 'It is stalemate, so the game ends in a draw.' : 'It lets the game end in a draw.'
  if (against !== null && against > 0)
    return against === 1
      ? `${colorName(foe)} can answer ${answer}, checkmate.`
      : `${colorName(foe)} can now force checkmate in ${against} moves, starting with ${answer}.`
  if (had !== null && had > 0) return `${colorName(me)} had a forced checkmate in ${had} and let it go.`

  const lost = haul(fen, [uci, ...reply.pv], foe)
  const anyway = haul(fen, best.pv, foe)
  if (lost && lost.net > (anyway?.net ?? 0)) {
    const what = haulText(lost, NAMES[me])
    if (lost.sans.length === 2) return `${answer} ${lost.promoted ? 'gets' : 'wins'} ${what}.`
    return `After ${answer}, ${colorName(foe)} wins ${what}: ${lost.sans.slice(1).join(' ')}.`
  }
  const missed = haul(fen, best.pv, me)
  const got = haul(fen, [uci, ...reply.pv], me)
  if (missed && missed.net > (got?.net ?? 0)) return `It misses the chance to win ${haulText(missed, NAMES[foe])}.`

  const point = sentence(
    reasons(next, reply.pv, { you: me, names: NAMES, taken: captured ? { square: uci.slice(2, 4) as Square, type: captured } : null }),
  )
  const swing = `Before it, ${standing(white(before.score, me))}. After it, ${standing(white(after.score, foe))}.`
  const same = standing(white(before.score, me)) === standing(white(after.score, foe))
  return `${point ? `${colorName(foe)} can answer with ${answer}. ${point}` : 'There is no single simple reason.'} ${
    same ? `The score moves from ${evalText(white(before.score, me))} to ${evalText(white(after.score, foe))}.` : swing
  }`
}

/** Why the engine's first choice is good, such as "It wins Black's knight." */
export function whyBest(fen: string, before: Eval, taken: Taken | null): string | null {
  return sentence(reasons(fen, before.lines[0].pv, { you: fen.split(' ')[1] as Color, names: NAMES, taken, mate: mateIn(before.score) }))
}

export interface Comment {
  title: string
  text: string
  /** The better move, when there was one worth naming. */
  better: string | null
}

export function comment(c: MoveContext): Comment {
  const { fen, uci, before, after, graded } = c
  const san = playUci(new Chess(fen), uci).san
  const title = `${numbered(fen, san)} is ${GRADE_INFO[graded.grade].name}`
  const best = before.lines[0]
  if (['inaccuracy', 'mistake', 'blunder'].includes(graded.grade)) {
    const better = playUci(new Chess(fen), best.move).san
    return { title, better, text: `${trouble(c)} Best was ${better}. ${whyBest(fen, before, c.taken) ?? ''}`.trim() }
  }
  const mate = mateIn(-after.score)
  // Praise for small gains would be misleading when the king is lost anyway.
  if (mate !== null && mate < 0)
    return { title, better: null, text: `${colorName(other(fen.split(' ')[1] as Color))} has a forced checkmate in ${-mate} whatever happens here.` }
  const why = sentence(
    reasons(fen, [uci, ...(after.lines[0]?.pv ?? [])], {
      you: fen.split(' ')[1] as Color, names: NAMES, taken: c.taken, mate: mate !== null && mate > 0 ? mate + 1 : null,
    }),
  )
  if (graded.grade === 'brilliant') return { title, better: null, text: `It offers material, and it works. ${why ?? ''}`.trim() }
  const nicer = graded.grade === 'good' && graded.loss >= 2 && best ? playUci(new Chess(fen), best.move).san : null
  return { title, better: nicer, text: `${why ?? ''}${nicer ? ` ${nicer} was slightly better.` : ''}`.trim() }
}
