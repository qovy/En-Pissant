import { Chess } from 'chess.js'
import { PIECE_NAME } from '../board/pieces'
import { other, type Color, type Square } from '../core/types'
import type { Line } from '../engine/engine'
import { mateIn, winChance, type Thought } from './analyst'
import type { Help } from './coaches'
import { haul, playUci, type Taken } from './exchange'
import { haulText, reasons, sentence, type Context, type Threat } from './reasons'
import type { Cue } from './voices'

/** Picks a line in the coach's own voice. */
export type Say = (cue: Cue) => string

export interface Note {
  label?: 'Your move' | 'My move'
  tone: 'plain' | 'good' | 'bad'
  text: string
  /** The least help at which this is shown without asking. */
  from: Help
}

const sanOf = (fen: string, uci: string) => playUci(new Chess(fen), uci).san

/** An engine score from your side in words, such as "1.4 pawns better" or "mate in 3 for me". */
export function scoreText(yours: number): string {
  const mate = mateIn(yours)
  if (mate !== null) return `mate in ${Math.abs(mate)} for ${mate > 0 ? 'you' : 'me'}`
  const p = Math.abs(yours / 100)
  return p < 0.15 ? 'level' : `${p.toFixed(1)} pawns ${yours > 0 ? 'better' : 'worse'}`
}

export interface Judged {
  /** Position before your move. */
  fen: string
  uci: string
  san: string
  before: Thought
  /** The coach's best reply, or null when your move ended the game. */
  reply: Line | null
  /** Score for you before and after. */
  was: number
  now: number
  /** Winning chances thrown away, in percent. */
  loss: number
  isBest: boolean
  threat: Threat | null
  taken: Taken | null
}

export function judge(p: Omit<Judged, 'was' | 'now' | 'loss' | 'isBest' | 'san'>): Judged {
  const chess = new Chess(p.fen)
  const { san } = playUci(chess, p.uci)
  const isBest = p.uci === p.before.best.move
  const was = p.before.score
  const over = chess.isCheckmate() ? 9999 : 0
  const now = p.reply ? -p.reply.score : over
  return { ...p, san, isBest, was, now, loss: isBest ? 0 : Math.max(0, winChance(was) - winChance(now)) }
}

const ctx = (j: Judged): Context => ({
  you: j.fen.split(' ')[1] as Color,
  taken: j.taken,
  threat: j.threat,
  mate: mateIn(j.was),
})

/** Why the best move is good, said as "It ...". */
const whyBest = (j: Judged) => sentence(reasons(j.fen, j.before.best.pv, ctx(j)))

/**
 * What a bad move allows or misses. `giveAway` says whether the better move may be named: a warning
 * must leave you something to find.
 */
export function whyBad(j: Judged, giveAway: boolean): string {
  const you = j.fen.split(' ')[1] as Color
  const me = other(you)
  const chess = new Chess(j.fen)
  const { captured } = playUci(chess, j.uci)
  const justTaken = captured ? { square: j.uci.slice(2, 4) as Square, type: captured } : null
  const after = chess.fen()
  const parts: string[] = []
  const answer = j.reply && sanOf(after, j.reply.move)

  const mateAgainst = mateIn(j.now)
  if (j.reply && mateAgainst !== null && mateAgainst < 0) {
    const n = -mateAgainst
    parts.push(n === 1 ? `${answer} would be checkmate.` : `It lets me force checkmate in ${n} moves, starting with ${answer}.`)
  } else if (j.reply) {
    // Counted from before your move, so that an even swap is never called a loss.
    const taken = haul(j.fen, [j.uci, ...j.reply.pv], me)
    const anyway = haul(j.fen, j.before.best.pv, me)
    if (taken && taken.net > (anyway?.net ?? 0)) {
      const text = haulText(taken, 'your')
      parts.push(
        taken.sans.length === 2 ? `${answer} ${taken.promoted ? 'gets me' : 'wins'} ${text}.` : `After ${answer} I win ${text}: ${taken.sans.slice(1).join(' ')}.`,
      )
    }
  } else if (chess.isStalemate()) parts.push('It is stalemate, so the game ends as a draw.')
  else if (chess.isDraw()) parts.push('It ends the game as a draw.')

  const hadMate = mateIn(j.was)
  const missed = haul(j.fen, j.before.best.pv, you)
  const got = j.reply ? haul(j.fen, [j.uci, ...j.reply.pv], you) : null
  if (hadMate !== null && hadMate > 0 && !((mateIn(j.now) ?? -1) > 0))
    parts.push(giveAway ? `You had checkmate in ${hadMate}.` : 'There is a forced checkmate here for you.')
  else if (missed && missed.net > (got?.net ?? 0) && !parts.length)
    parts.push(giveAway ? `You could have won ${haulText(missed, 'my')}.` : `There is a chance to win ${haulText(missed, 'my')} here.`)

  if (!parts.length) {
    const point = j.reply && sentence(reasons(after, j.reply.pv, { you, taken: justTaken }))
    parts.push(
      `${point ? `I can answer with ${answer}. ${point}` : 'I cannot pin it on one simple thing.'} When I look ahead, your position goes from ${scoreText(j.was)} to ${scoreText(j.now)}.`,
    )
  }
  return parts.join(' ')
}

/** Feedback on the move you made. */
export function aboutYourMove(j: Judged, say: Say): Note {
  const label = 'Your move' as const
  const next = j.before.others[0]
  if (j.isBest) {
    const only = !!next && winChance(j.was) - winChance(next.score) >= 12
    const why = whyBest(j) ?? ''
    return {
      label, tone: 'good', from: only ? 'some' : 'lots',
      text: only ? `${say('praise')} ${j.san} was the best move, and nothing else came close. ${why}`.trim() : `${say('good')} ${j.san} was my first choice too. ${why}`.trim(),
    }
  }
  const best = sanOf(j.fen, j.before.best.move)
  if (j.loss < 3) {
    const line = j.reply ? [j.uci, ...j.reply.pv] : [j.uci]
    const why = sentence(reasons(j.fen, line, { ...ctx(j), mate: mateIn(j.now) !== null ? null : undefined })) ?? ''
    return { label, tone: 'good', from: 'lots', text: `${say('good')} ${why}`.trim() }
  }
  const better = `${best} was ${j.loss < 10 ? 'a little ' : ''}better. ${whyBest(j) ?? ''}`.trim()
  if (j.loss < 10) return { label, tone: 'plain', from: 'lots', text: `${say('soso')} ${better}` }
  return { label, tone: 'bad', from: 'some', text: `${say('bad')} ${whyBad(j, true)} ${better}` }
}

export const warning = (j: Judged, say: Say) => `${say('warn')} ${whyBad(j, false)}`

export interface MyMove {
  fen: string
  uci: string
  taken: Taken | null
  /** Your best line in the new position, or null when the game is over. */
  next: Line | null
  /** Score for the coach before its move, when that was worked out. */
  was: number | null
  threat: Threat | null
}

/** What the coach's own move does, whether it was any good, and what it threatens. */
export function aboutMyMove(m: MyMove, help: Help, say: Say): Note[] {
  const you = other(m.fen.split(' ')[1] as Color)
  const chess = new Chess(m.fen)
  const { san } = playUci(chess, m.uci)
  const now = m.next ? -m.next.score : null
  const mate = now === null ? null : mateIn(now)
  // `now` is counted after this move, so the move itself adds one.
  const why = sentence(reasons(m.fen, [m.uci, ...(m.next?.pv ?? [])], { you, taken: m.taken, mate: mate !== null && mate > 0 ? mate + 1 : null }))
  const notes: Note[] = [
    {
      label: 'My move', tone: 'plain', from: 'some',
      text: `I played ${san}. ${why ?? 'It has no single big point. I am just improving my position.'}`,
    },
  ]
  if (m.was !== null && now !== null && winChance(m.was) - winChance(now) >= 12)
    notes.push({ tone: 'plain', from: 'some', text: `${say('unsure')} See if you can punish it.` })
  else if (m.threat) {
    const { threat } = m
    const what = threat.mate
      ? threat.mate === 1 ? `${threat.san}, checkmate` : `${threat.san}, with checkmate in ${threat.mate}`
      : `${threat.san}, winning ${haulText(threat.haul!, 'your')}`
    if (help !== 'lots' && (threat.mate || threat.haul!.net >= 3))
      notes.push({ tone: 'plain', from: 'some', text: 'Careful. If you do nothing, I have something nasty. Can you spot it?' })
    notes.push({ tone: 'plain', from: 'lots', text: `Watch out. I am threatening ${what}.` })
  }
  return notes
}

export interface Hint {
  step: 1 | 2 | 3
  text: string
  piece?: Square
  arrow?: { from: Square; to: Square }
}

/** One step more help towards the best move: a nudge, then the piece, then the move. */
export function hint(step: 1 | 2 | 3, p: { fen: string; thought: Thought; threat: Threat | null; taken: Taken | null }, say: Say): Hint {
  const { fen, thought, threat } = p
  const chess = new Chess(fen)
  const you = chess.turn()
  const uci = thought.best.move
  const from = uci.slice(0, 2) as Square
  const to = uci.slice(2, 4) as Square
  const found = reasons(fen, thought.best.pv, { you, threat, taken: p.taken, mate: mateIn(thought.score) })
  const piece = PIECE_NAME[chess.get(from)!.type]
  const { san, captured } = playUci(chess, uci)
  if (step === 3) {
    const why = sentence(found) ?? 'I cannot point to one simple reason. It just comes out best when I look ahead.'
    return { step, text: `${say('move')} ${san}. ${why}`, arrow: { from, to } }
  }
  if (step === 2) return { step, text: `${say('piece')} Your ${piece} on ${from} has the best move.`, piece: from }
  const has = (...kinds: string[]) => found.some((r) => kinds.includes(r.kind))
  const text = has('mate') ? 'There is a forced checkmate here. Look at every check.'
    : has('promotes') ? 'One of your pawns is ready for a promotion.'
    : has('wins') ? (captured ? 'You can win something. Look at your captures.' : 'You can win something, but not with a capture right away.')
    : has('escape') ? 'You are in check. Compare your ways out.'
    : has('stops') ? 'Ask yourself what I would do if it were my turn.'
    : has('fork') ? 'One of your pieces can attack two things at once.'
    : has('saves', 'protects') ? 'One of your pieces needs looking after.'
    : has('pin') ? 'You can pin something down.'
    : has('retake') ? 'I just took something. Can you take back?'
    : captured ? 'Look at your captures. One of them is best.'
    : has('castle') ? 'How safe is your king?'
    : has('develop', 'path') ? 'Some of your pieces are still waiting to join the game.'
    : has('passed') ? 'Which of your pawns can run?'
    : has('centre') ? 'Who controls the middle of the board?'
    : has('threaten', 'attack', 'check') ? 'Can you attack something?'
    : has('king') ? 'With so few pieces left, what should your king be doing?'
    : has('roam', 'file') ? 'One of your pieces is boxed in. Give it more room.'
    : 'I see no quick win for you. Look for a calm move that makes one of your pieces better.'
  return { step, text: `${say('nudge')} ${text}` }
}
