import { describe, expect, it } from 'vitest'
import { trackPieces } from '../src/board/track'
import { boardMap, DEFAULT_POSITION } from '../src/core/rules'
import { game, play } from './helpers'

describe('piece identity across positions', () => {
  const at = (list: ReturnType<typeof trackPieces>, sq: string) => list.find((p) => p.square === sq)!
  it('keeps the same piece through moves, castling and promotion, and back', () => {
    const fen = '4k3/P7/8/8/8/8/8/4K2R w K - 0 1'
    const g = play(game(fen), 'e1g1 e8e7 a7a8q')
    const a = trackPieces([], boardMap(fen))
    const b = trackPieces(a, boardMap(g.fen))
    expect(at(b, 'g1').id).toBe(at(a, 'e1').id)
    expect(at(b, 'f1').id).toBe(at(a, 'h1').id)
    expect(at(b, 'a8').id).toBe(at(a, 'a7').id)
    expect(at(trackPieces(b, boardMap(fen)), 'a7').id).toBe(at(a, 'a7').id)
  })
  it('never loses, duplicates or invents pieces over a long jump', () => {
    const g = play(game(), 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 c7c6 g1f3 g8f6 f1c4 c8f5')
    const list = trackPieces(trackPieces([], boardMap(DEFAULT_POSITION)), boardMap(g.fen))
    expect(Object.fromEntries(list.map((p) => [p.square, { color: p.color, type: p.type }]))).toEqual(boardMap(g.fen))
    expect(new Set(list.map((p) => p.id)).size).toBe(list.length)
  })
})
