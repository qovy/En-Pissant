import type { Color } from '../core/types'

export interface Drill {
  id: string
  title: string
  fen: string
  goal: 'win' | 'draw'
  /** Over as soon as a new queen is safe. The rest is the queen drill. */
  untilQueen?: boolean
  about: string
  tip: string
}

const win = (id: string, title: string, fen: string, about: string, tip: string, untilQueen = false): Drill => ({ id, title, fen, goal: 'win', about, tip, ...(untilQueen && { untilQueen }) })
const draw = (id: string, title: string, fen: string, about: string, tip: string): Drill => ({ id, title, fen, goal: 'draw', about, tip })

export const DRILL_GROUPS: { title: string; drills: Drill[] }[] = [
  {
    title: 'Checkmates',
    drills: [
      win('two-rooks', 'Two rooks', '8/8/8/4k3/8/8/8/K5RR w - - 0 1', 'The ladder: one rook holds the line, the other gives check.', 'If the king comes close, slide the rook to the far side of the board.'),
      win('queen', 'Queen', '8/8/8/4k3/8/8/8/K2Q4 w - - 0 1', 'Shrink the cage, bring your king, and beware of stalemate.', 'Put the queen a knight\'s jump away from the king and follow him.'),
      win('rook', 'Rook', '8/8/8/3k4/8/8/4R3/4K3 w - - 0 1', 'Make the box smaller until the kings stand face to face on the edge.', 'When nothing seems to work, make a waiting move with the rook.'),
      win('two-bishops', 'Two bishops', '8/8/8/3k4/8/8/8/2B1KB2 w - - 0 1', 'Two diagonals side by side are a fence. Drive him into a corner.', 'Keep the bishops next to each other in the middle and bring your king.'),
      win('bishop-knight', 'Bishop and knight', '8/8/8/3k4/8/8/8/2B1K1N1 w - - 0 1', 'The hardest basic mate. It only works in a corner of your bishop\'s colour.', 'First push the king to the edge, then along it to the dark corner. You have 50 moves.'),
    ],
  },
  {
    title: 'Kings and pawns',
    drills: [
      win('king-pawn', 'King and pawn', '8/8/4k3/8/8/2K5/4P3/8 w - - 0 1', 'The most important endgame of all. The king leads, the pawn follows.', 'Get your king in front of the pawn and take the opposition.', true),
      win('spare-move', 'The spare move', '8/3k4/8/3K4/8/3P4/8/8 w - - 0 1', 'The kings face each other. Your pawn can still wait, and that wins.', 'Use a pawn move when you need to pass the turn.', true),
      win('only-move', 'One chance', '8/6p1/5k2/5P2/5K2/6P1/8/8 w - - 0 1', 'Only one move wins. All others throw it away.', 'Protect your front pawn with the other one.', true),
      win('breakthrough', 'The breakthrough', '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1', 'Give up two pawns and queen the third.', 'Start with the pawn in the middle.', true),
      win('majority', 'Extra pawn', '6k1/5ppp/p7/8/8/8/PP3PPP/6K1 w - - 0 1', 'Two against one on the queenside. Turn it into a queen.', 'Bring the king to the middle first. Then the pawn without an enemy in front of it goes first.', true),
      win('outside', 'Outside passed pawn', '8/5p1p/k5p1/P7/1K6/6PP/5P2/8 w - - 0 1', 'Your a-pawn is bait. While he eats it, you eat the rest.', 'Run to the other side with your king.', true),
      draw('hold-pawn', 'Hold the pawn', '8/4k3/8/3KP3/8/8/8/8 b - - 0 1', 'A pawn down, but your king is in the way.', 'Go straight back when you must step back, and face his king when he comes forward.'),
      draw('edge-pawn', 'The edge pawn', '8/1k6/8/K7/P7/8/8/8 b - - 0 1', 'A pawn on the edge does not win if you hold the corner.', 'Stay near a8 and never leave.'),
      draw('reti', 'Réti\'s miracle', '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', 'One pawn too far away to catch, the other about to fall. And still a draw.', 'Walk along the diagonal, towards both pawns at once.'),
    ],
  },
  {
    title: 'Rooks',
    drills: [
      win('lucena', 'Lucena: the bridge', '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', 'Your king is in front of the pawn and has to get out.', 'Rook to the fourth rank, check, king out, and use the rook as an umbrella.', true),
      win('rook-pawn', 'Rook behind the pawn', '6k1/5pp1/7p/8/P7/8/1r3PPP/R5K1 w - - 0 1', 'A healthy extra pawn with your rook behind it.', 'Push while it is safe, and bring your king to help.', true),
      draw('philidor', 'Philidor: the wall', '4k3/7R/r7/4P3/3K4/8/8/8 b - - 0 1', 'Your rook on the sixth rank keeps his king out.', 'Wait on the sixth rank. When the pawn steps there, give checks from behind.'),
      draw('checks', 'Checks from far away', '3k4/R7/8/3KP3/8/8/8/5r2 b - - 0 1', 'His king has come too close for the wall. Use distance instead.', 'Keep your rook far away from his king, and check whenever he has no shelter.'),
    ],
  },
  {
    title: 'Bishops, knights and queens',
    drills: [
      win('piece-up', 'A knight up', '6k1/5ppp/8/8/8/2N5/5PPP/6K1 w - - 0 1', 'Three pawns each, and you have a knight. Win it calmly.', 'King to the middle first, then attack the pawns with both pieces.', true),
      win('queen-pawn', 'Queen against pawn', '8/8/8/Q7/8/K7/3pk3/8 w - - 0 1', 'The pawn is one step away. Stop it, and bring your king closer.', 'Check until his king has to step in front of his own pawn. Each time, move your king one step.'),
      win('queen-rook', 'Queen against rook', '8/8/8/3k4/3r4/8/8/KQ6 w - - 0 1', 'A real test. Drive the king to the edge, then separate him from his rook.', 'Look for checks that fork king and rook.'),
      draw('wrong-bishop', 'The wrong bishop', '8/5k2/7K/7P/8/8/8/3B4 b - - 0 1', 'Bishop and pawn against nothing, and you can hold.', 'Into the corner, and stay there.'),
      draw('opposite-bishops', 'Opposite bishops', '8/3k1b2/8/3PP3/3K4/8/8/2B5 b - - 0 1', 'Two pawns down. His bishop cannot touch your squares.', 'Keep both pawns from stepping onto light squares, or give your bishop for the two of them.'),
      draw('bishop-corner', 'Bishop against rook', '7k/8/6K1/8/8/8/1R6/7b b - - 0 1', 'There are safe corners and deadly ones. This one is safe.', 'Block checks on g8. If he takes your bishop there, it is often stalemate.'),
      draw('corner-trick', 'The stalemate trick', '8/8/8/8/6K1/1Q6/2p5/1k6 b - - 0 1', 'Pawn against queen, and you hold it because you may be stalemated.', 'Step into the corner. If she takes your pawn, you have no moves left.'),
    ],
  },
]

export const DRILLS = DRILL_GROUPS.flatMap((g) => g.drills)
export const findDrill = (id: string) => DRILLS.find((d) => d.id === id)

/** Own moves to survive before a draw counts as held. */
export const HOLD = 15
/** Known wins score at least 180 with this engine and known draws at most 60, so anything in between will do. */
const STILL_WINNING = 100
const STILL_HOLDING = -250

/** Whether the goal is still within reach. `score` is from the side of the person playing. */
export const onTrack = (d: Drill, score: number) => (d.goal === 'win' ? score >= STILL_WINNING : score >= STILL_HOLDING)
export const sideOf = (d: Drill) => d.fen.split(' ')[1] as Color
