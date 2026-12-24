import { writeFileSync } from 'node:fs'
import { Chess, type Square } from 'chess.js'
import { beforeAll, describe, expect, it } from 'vitest'
import { winChance } from '../../src/coach/analyst'
import { lesson, type Saying } from './lessons'
import { engine } from './match'

const TYPE: Record<string, string> = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' }
const SAN = '(?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?'
const flip = (fen: string) => fen.replace(/ ([wb]) (\S+) \S+/, (_, c, r) => ` ${c === 'w' ? 'b' : 'w'} ${r} -`)

/**
 * Reads a sentence the way a person would and checks each claim on the board with plain chess.js,
 * sharing no code with the coach. Returns what is wrong with it.
 */
function lies(s: Saying): string[] {
  const bad: string[] = []
  const start = new Chess(s.fen)
  const mover = start.turn()
  const you = s.kind === 'mine' ? (mover === 'w' ? 'b' : 'w') : mover
  const colour = (w: string) => (w === 'your' ? you : you === 'w' ? 'b' : 'w')
  const move = start.move({ from: s.uci.slice(0, 2), to: s.uci.slice(2, 4), promotion: s.uci[4] })
  const after = start.fen()
  // The better move is discussed too, so allow positions right after any legal move by name.
  const named = [...s.text.matchAll(new RegExp(`(?<![\\w-])${SAN}(?![\\w])`, 'g'))].map((m) => m[0]).filter((x) => /[a-hO]/.test(x))
  const boards = [s.fen, after]
  for (const from of [s.fen, after, flip(after)])
    for (const san of named) {
      const c = new Chess(from)
      try {
        c.move(san)
        boards.push(c.fen())
      } catch {
        // Belongs to one of the other positions.
      }
    }
  const has = (sq: string, type: string, c: string) =>
    boards.some((f) => {
      const p = new Chess(f).get(sq as Square)
      return p?.type === TYPE[type] && p.color === c
    })
  for (const [all, who, type, sq] of s.text.matchAll(/\b(your|my) (pawn|knight|bishop|rook|queen|king) on ([a-h][1-8])/g))
    if (!has(sq, type, colour(who))) bad.push(`no such piece: ${all}`)

  // Lines of moves, in brackets or after a colon, must be legal from start to end.
  for (const m of s.text.matchAll(new RegExp(`[(:] ?((?:${SAN} ?)+)`, 'g'))) {
    const legal = [s.fen, after].some((f) => {
      const c = new Chess(f)
      try {
        m[1].trim().split(/\s+/).forEach((x) => c.move(x))
        return true
      } catch {
        return false
      }
    })
    if (!legal) bad.push(`illegal line: ${m[1]}`)
  }
  // Every move mentioned on its own must be playable in one of the positions under discussion.
  for (const m of s.text.matchAll(new RegExp(`(?:^~ ?|After |starting with |answer with |threat of |threatening |~ )(${SAN})(?![\\w])`, 'g'))) {
    const legal = [s.fen, after, flip(after), flip(s.fen)].some((f) => {
      try {
        return !!new Chess(f).move(m[1])
      } catch {
        return false
      }
    })
    if (!legal) bad.push(`illegal move: ${m[1]}`)
  }
  for (const [, san, type] of s.text.matchAll(new RegExp(`(${SAN}) wins your (\\w+)\\.`, 'g'))) {
    const c = new Chess(after)
    if (c.move(san).captured !== TYPE[type]) bad.push(`${san} does not take a ${type}`)
  }
  for (const [, who, type, sq] of s.text.matchAll(/threatens to take (your|my) (\w+) on ([a-h][1-8])/g)) {
    const ok = boards.some((f) => {
      try {
        const c = new Chess(flip(f))
        return c.turn() !== colour(who) && c.get(sq as Square)?.type === TYPE[type] && c.moves({ verbose: true }).some((m) => m.to === sq)
      } catch {
        return false
      }
    })
    if (!ok) bad.push(`cannot take on ${sq}`)
  }
  for (const [, who, type, sq] of s.text.matchAll(/pins (your|my) (\w+) on ([a-h][1-8]) to the king/g)) {
    const ok = boards.some((f) => {
      const c = new Chess(f)
      const p = c.get(sq as Square)
      if (p?.type !== TYPE[type] || p.color !== colour(who)) return false
      const king = c.findPiece({ type: 'k', color: p.color })[0]
      const foe = p.color === 'w' ? 'b' : 'w'
      const before = c.isAttacked(king, foe)
      c.remove(sq as Square)
      return !before && c.isAttacked(king, foe)
    })
    if (!ok) bad.push(`not pinned: ${sq}`)
  }
  if (/^~ ?I played|^I played/.test(s.text) && !s.text.includes(`I played ${move.san}.`)) bad.push('names the wrong move')
  return bad
}

let all: Saying[] = []
beforeAll(async () => {
  // Evenly matched and fairly short, because mistakes only matter while the game is still open.
  const pupils = Array.from({ length: 20 }, (_, i) => [i + 1 + Number(process.env.SEED ?? 0), 300 + (i % 5) * 250, 300 + (i % 5) * 250 + (i % 4) * 100])
  // Four at a time, one engine each.
  const next = pupils.values()
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (const [seed, pupil, coach] of next) all.push(...(await lesson(seed, pupil, coach, 44)))
    }),
  )
  if (process.env.OUT) writeFileSync(process.env.OUT, all.map((s) => `${s.kind} ${s.text}   {${s.fen}} ${s.uci}`).join('\n'))
}, 200_000)

describe('the coach tells the truth', () => {
  it('says nothing the board contradicts', () => {
    expect(all.length).toBeGreaterThan(800)
    expect(all.flatMap((s) => lies(s).map((l) => `${l} | ${s.text} | ${s.fen} ${s.uci}`))).toEqual([])
  })

  it('the lie detector itself works', () => {
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3'
    const say = (text: string): Saying => ({ kind: 'hint3', text, fen, uci: 'f1b5' })
    expect(lies(say('~ Bb5. It attacks my knight on c6.'))).toEqual([])
    expect(lies(say('~ Bb5. It attacks my rook on c6.'))).not.toEqual([])
    expect(lies(say('~ Bb5. It pins my knight on c6 to the king.'))).not.toEqual([])
    expect(lies(say('~ Bb6. It gives check.'))).not.toEqual([])
    expect(lies(say('~ Bb5. It leads to winning a pawn (Bb5 a6 Bxd7).'))).not.toEqual([])
  })

  it('what it calls won stays won in a deeper search', async () => {
    const material = (c: Chess, side: string) =>
      c.board().flat().reduce((n, p) => n + (p ? { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }[p.type] * (p.color === side ? 1 : -1) : 0), 0)
    const claims = all
      .filter((s) => ['hint3', 'mine'].includes(s.kind) && /It (wins|leads to winning)/.test(s.text) || (s.kind === 'warning' && / wins your | I win /.test(s.text)))
      .filter((_, i) => i % 2 === 0)
      .slice(0, 120)
    const queue = claims.values()
    const broken: string[] = []
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        const e = engine()
        for (const s of queue) {
          const c = new Chess(s.fen)
          const winner = s.kind === 'warning' ? (c.turn() === 'w' ? 'b' : 'w') : c.turn()
          const start = material(c, winner)
          c.move({ from: s.uci.slice(0, 2), to: s.uci.slice(2, 4), promotion: s.uci[4] })
          const brackets = new RegExp(`[(:] ((?:${SAN} ?)+)`).exec(s.text)?.[1].trim().split(' ')
          const line = s.kind === 'warning' ? (brackets ?? [new RegExp(`(?:answer with )?(${SAN})(?:\\. It)? wins your`).exec(s.text)![1]]) : (brackets?.slice(1) ?? [])
          line.forEach((x) => c.move(x))
          const mover = c.turn()
          const r = await e.search({ startFen: c.fen(), moves: [], limit: { depth: 18, moveTimeMs: 1000 } })
          // Follow best play and take the kindest reading of the last few positions, as a swap may be half done.
          const seen = [material(c, winner)]
          for (const m of (r.lines[0]?.pv ?? []).slice(0, 8)) {
            c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
            seen.push(material(c, winner))
          }
          const forWinner = mover === winner ? r.score : -r.score
          if (Math.max(...seen.slice(-3)) - start < 1 && forWinner < 9000) broken.push(`${s.text} | ${s.fen}`)
        }
        e.dispose()
      }),
    )
    if (process.env.OUT) writeFileSync(`${process.env.OUT}.wins`, `wins ${claims.length}, broken ${broken.length}\n${broken.join('\n')}\n`)
    expect(claims.length).toBeGreaterThan(40)
    expect(broken.length / claims.length, broken.join('\n')).toBeLessThanOrEqual(0.05)
  }, 120_000)

  it('a much deeper search agrees with its warnings, its praise and its mates', async () => {
    const judged = all.filter((s) => s.kind === 'yours')
    const mates = all.filter((s) => /^hint3|^mine/.test(s.kind) && /forces checkmate/.test(s.text)).slice(0, 10)
    const alarms = judged.filter((s) => s.judged!.loss >= 10).slice(0, 50)
    const calm = judged.filter((s) => s.judged!.loss < 10)
    const sample = calm.filter((_, i) => i % Math.ceil(calm.length / 50) === 0)
    const deep: Record<string, number> = {}
    const jobs = [...alarms, ...sample].values()
    const proofs = mates.values()
    const wrongMates: string[] = []
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        const e = engine()
        for (const s of jobs) {
          const limit = { depth: 19, moveTimeMs: 1200 }
          const best = await e.search({ startFen: s.fen, moves: [], limit })
          const c = new Chess(s.fen)
          c.move({ from: s.uci.slice(0, 2), to: s.uci.slice(2, 4), promotion: s.uci[4] })
          const now = c.isGameOver() ? (c.isCheckmate() ? 9999 : 0) : -(await e.search({ startFen: s.fen, moves: [s.uci], limit })).score
          deep[s.fen + s.uci] = best.move === s.uci ? 0 : winChance(best.score) - winChance(now)
        }
        for (const s of proofs) {
          const r = await e.search({ startFen: s.fen, moves: [s.uci], limit: { depth: 22, moveTimeMs: 2500 } })
          if (r.score > -9000) wrongMates.push(`${s.text} ${s.fen}`)
        }
        e.dispose()
      }),
    )
    const loss = (s: Saying) => deep[s.fen + s.uci]
    const falseAlarms = alarms.filter((s) => loss(s) < s.judged!.loss / 3)
    const missed = sample.filter((s) => loss(s) >= 20)
    if (process.env.OUT) writeFileSync(`${process.env.OUT}.deep`, `alarms ${alarms.length}, false ${falseAlarms.length}; calm ${sample.length}, missed ${missed.length}; mates ${mates.length}, wrong ${wrongMates.length}\n`)
    expect(alarms.length).toBeGreaterThan(25)
    expect(falseAlarms.length / alarms.length).toBeLessThanOrEqual(0.08)
    expect(missed.length / sample.length).toBeLessThanOrEqual(0.05)
    expect(wrongMates).toEqual([])
  }, 200_000)
})
