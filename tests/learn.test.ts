import { describe, expect, it } from 'vitest'
import { LESSONS, SECTIONS } from '../src/learn/lessons'
import { advance, begin, fewest, open, sideOf, wanted } from '../src/learn/run'

const steps = LESSONS.flatMap((l) => l.steps.map((s, i) => ({ l, s, at: `${l.id} ${i + 1}` })))

describe('the lessons', () => {
  it('have their own names, and something to do in each', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    expect(new Set(LESSONS.map((l) => l.title)).size).toBe(LESSONS.length)
    for (const l of LESSONS) expect(l.steps.filter((s) => ['collect', 'tap', 'find'].includes(s.kind)).length, l.id).toBeGreaterThanOrEqual(2)
    expect(SECTIONS.every((s) => s.lessons.length)).toBe(true)
  })

  it('only use positions and moves the rules allow', () => {
    const bad: string[] = []
    for (const { s, at } of steps) {
      try {
        const chess = open(s.fen)
        const kings = s.fen.split(' ')[0].replace(/[^kK]/g, '')
        if (s.kind === 'find' && kings.length !== 2) bad.push(`${at}: needs both kings`)
        if (kings.length === 2) {
          const c = open(s.fen.replace(/ [wb] /, chess.turn() === 'w' ? ' b ' : ' w '))
          if (c.isCheck()) bad.push(`${at}: the side that just moved is in check`)
        }
        if (/^[pP]|\/[^/]*[pP][^/]*$/.test(s.fen.split(' ')[0]) || /[pP]/.test(s.fen.split('/')[0])) bad.push(`${at}: pawn on the last rank`)
        for (const a of s.arrows ?? []) if (a.from === a.to || !/^[a-h][1-8]$/.test(a.from) || !/^[a-h][1-8]$/.test(a.to)) bad.push(`${at}: arrow`)
        if (s.kind === 'find') {
          let run = begin(s)
          while (!run.done) {
            if (wanted(run)) {
              const c = open(run.fen)
              const now = c.moves()
              if (!now.includes(wanted(run)!)) bad.push(`${at}: write ${wanted(run)} as in ${now.filter((m) => m.startsWith(wanted(run)!.slice(0, 2)))}`)
            }
            run = advance(run)
          }
          if ((s.line.length % 2 === 1) === !!s.lead) bad.push(`${at}: must end with your move`)
          const first = open(s.fen)
          if (s.lead) first.move(s.line[0])
          for (const san of Object.keys(s.wrong ?? {})) first.move(san), first.undo()
          if (s.line.length === (s.lead ? 2 : 1)) for (const san of s.also?.[0] ?? []) first.move(san), first.undo()
        }
        if (s.kind === 'ask' && (!s.options[s.answer] || new Set(s.options).size !== s.options.length)) bad.push(`${at}: options`)
      } catch (e) {
        bad.push(`${at}: ${(e as Error).message}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('know the fewest moves for every collecting exercise', () => {
    const bad: string[] = []
    for (const { s, at } of steps)
      if (s.kind === 'collect') {
        const path = fewest(s.fen, s.drops)
        if (path?.length !== s.best) bad.push(`${at}: says ${s.best}, but it takes ${path?.length}`)
      }
    expect(bad).toEqual([])
  })

  it('tell the truth about the rules', () => {
    const bad: string[] = []
    for (const { s, at } of steps)
      for (const claim of s.proof?.split(';').map((x) => x.trim()) ?? []) {
        const [word, what] = claim.split(' ')
        const c = open(s.fen)
        const sans = c.moves().map((m) => m.replace(/[+#]/, ''))
        const ok =
          word === 'mate' ? c.isCheckmate()
          : word === 'stalemate' ? c.isStalemate()
          : word === 'check' ? c.isCheck()
          : word === 'legal' ? sans.includes(what)
          : word === 'illegal' ? !sans.includes(what)
          : word === 'moves' ? s.kind === 'tap' && c.moves({ verbose: true }).filter((m) => m.from === what).map((m) => m.to).sort().join() === [...s.squares].sort().join()
          : word === 'loose' ? s.kind === 'tap' && c.board().flat().filter((p) => p && p.color === what && p.type !== 'k' && !c.attackers(p.square, p.color).length).map((p) => p!.square).sort().join() === [...s.squares].sort().join()
          : /^([wb]>\d+|=\d+|best|bad)$/.test(word)
        if (!ok) bad.push(`${at}: ${claim}`)
      }
    expect(bad).toEqual([])
  })

  it('show the board from the side you play', () => {
    for (const { s, at } of steps)
      if (s.kind === 'find') {
        const run = s.lead ? advance(begin(s)) : begin(s)
        expect(open(run.fen).turn(), at).toBe(sideOf(s))
      }
  })
})
