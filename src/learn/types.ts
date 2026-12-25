import type { Arrow, ArrowColour } from '../board/Arrows'
import type { Color, Square } from '../core/types'

interface Common {
  fen: string
  /** What the lesson says. **Double stars** make a word stand out. */
  text: string
  /** Seen from this side. Normally the side to move. */
  side?: Color
  arrows?: Arrow[]
  spots?: Partial<Record<Square, ArrowColour>>
  /**
   * What the text claims, in a form the tests can check: "w>200" or "b>200" (that side is winning by 200),
   * "=80" (level within 80), "mate", "stalemate", "check", "legal Nf3", "illegal O-O", "best Nf3", "bad Nf3",
   * "loose b" (the squares to tap are Black's unprotected pieces), "moves e4" (the squares to tap are the ones this piece can go to). Several are split by a semicolon.
   */
  proof?: string
}

/** Something to look at. */
export interface Show extends Common {
  kind: 'show'
}
/** Move the pieces to pick up every golden drop. Nobody answers, so it also works without kings. */
export interface Collect extends Common {
  kind: 'collect'
  drops: Square[]
  /** The fewest moves it can be done in. */
  best: number
  done: string
}
/** Tap all the squares that fit. */
export interface Tap extends Common {
  kind: 'tap'
  squares: Square[]
  done: string
}
/** Find the moves. The line holds yours and the replies in turn, in ordinary notation. */
export interface Find extends Common {
  kind: 'find'
  line: string[]
  /** The line starts with the other side's move, shown first. */
  lead?: boolean
  /** Other moves that are just as good, for each of your turns. Playing one also solves the exercise. */
  also?: string[][]
  /** The text already gives the move away, so the check for a single best move is not needed. */
  told?: boolean
  hint?: string
  /** What to say about tempting wrong moves. */
  wrong?: Record<string, string>
  done: string
}
/** A question about the position. */
export interface Ask extends Common {
  kind: 'ask'
  options: string[]
  /** Place of the right one in `options`. They are shown in this order. */
  answer: number
  done: string
}

export type Step = Show | Collect | Tap | Find | Ask

export interface Lesson {
  id: string
  title: string
  /** One line for the list. */
  about: string
  steps: Step[]
  /** Where to get more practice: a puzzle theme, an endgame or an opening course. */
  more?: { puzzles: string } | { endgame: string } | { opening: string } | { coordinates: true }
}

export interface Section {
  id: string
  title: string
  about: string
  lessons: Lesson[]
}
