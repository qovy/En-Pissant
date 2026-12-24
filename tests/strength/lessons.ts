import { Chess } from 'chess.js'
import { decide } from '../../src/bots/player'
import { Analyst, type Thought } from '../../src/coach/analyst'
import { playUci, type Taken } from '../../src/coach/exchange'
import { aboutMyMove, aboutYourMove, hint, judge, warning, type Judged, type Say } from '../../src/coach/explain'
import type { Threat } from '../../src/coach/reasons'
import type { Line } from '../../src/engine/engine'
import { bot, engine, seeded } from './match'

export interface Saying {
  kind: 'hint1' | 'hint2' | 'hint3' | 'warning' | 'yours' | 'mine'
  text: string
  /** The position the sentence is about, and the move it is about when there is one. */
  fen: string
  uci: string
  judged?: Judged
}

/** Leaves the coach's personality out, so only the claims remain. */
const plain: Say = () => '~'

/** Plays a lesson between a weak pupil and a coach, and collects everything the coach could say. */
export async function lesson(seed: number, pupilElo: number, coachElo: number, maxPlies: number): Promise<Saying[]> {
  const e = engine()
  const analyst = new Analyst(e)
  const rng = seeded(seed)
  const chess = new Chess()
  const startFen = chess.fen()
  const moves: string[] = []
  const out: Saying[] = []
  const you = seed % 2 ? 'w' : 'b'
  let coachScore: number | null = null
  let last: { fen: string; uci: string; taken: Taken | null } | null = null
  let taken: Taken | null = null
  while (!chess.isGameOver() && moves.length < maxPlies) {
    const fen = chess.fen()
    const mine = chess.turn() !== you
    let thought: Thought | null = null
    let threat: Threat | null = null
    if (!mine) {
      thought = (await analyst.look({ startFen, moves }))!
      threat = await analyst.threat(fen)
      if (last)
        for (const n of aboutMyMove({ ...last, next: thought.best, was: coachScore, threat }, 'lots', plain))
          out.push({ kind: 'mine', text: n.text, fen: last.fen, uci: last.uci })
      for (const step of [1, 2, 3] as const)
        out.push({ kind: `hint${step}`, text: hint(step, { fen, thought, threat, taken }, plain).text, fen, uci: thought.best.move })
    }
    const { move } = await decide(e, bot(mine ? coachElo : pupilElo), { startFen, moves, fen, searchMs: 40 }, rng)
    if (!mine) {
      let reply: Line | null
      if (move === thought!.best.move && thought!.best.pv.length > 1)
        reply = { move: thought!.best.pv[1], score: -thought!.best.score, pv: thought!.best.pv.slice(1) }
      else reply = await analyst.after({ startFen, moves: [...moves, move!] })
      const j = judge({ fen, uci: move!, before: thought!, reply, threat, taken })
      if (j.loss >= 10) out.push({ kind: 'warning', text: warning(j, plain), fen, uci: move!, judged: j })
      out.push({ kind: 'yours', text: aboutYourMove(j, plain).text, fen, uci: move!, judged: j })
      coachScore = reply?.score ?? null
    } else last = { fen, uci: move!, taken }
    const m = playUci(chess, move!)
    taken = m.captured ? { square: m.to, type: m.captured } : null
    moves.push(move!)
  }
  e.dispose()
  return out
}
