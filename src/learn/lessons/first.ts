import { ask, collect, find, show, tap } from '../build'
import type { Section } from '../types'

const EMPTY = '8/8/8/8/8/8/8/8'
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq'

export const first: Section = {
  id: 'first',
  title: 'How pieces move',
  about: 'Never played before? Start here.',
  lessons: [
    {
      id: 'board',
      title: 'The board',
      about: 'Every square has a name.',
      steps: [
        show(EMPTY, 'A chessboard has 64 squares. The columns are called **files** and go from a to h. The rows are called **ranks** and go from 1 to 8.', { spots: 'd1 d2 d3 d4 d5 d6 d7 d8 a5? b5? c5? e5? f5? g5? h5?' }),
        show(EMPTY, 'A square is named after its file and its rank, file first. This one is **d5**: file d, rank 5.', { spots: 'd5' }),
        tap(EMPTY, 'e4', 'Your turn. Tap the square **e4**.', 'That is e4, the most famous square in chess.'),
        tap(EMPTY, 'c6', 'Now find **c6**.', 'File c, rank 6. You have got it.'),
        tap(EMPTY, 'a2 b2 c2 d2 e2 f2 g2 h2', 'Tap every square of the **second rank**. White\'s pawns will stand there.', 'Eight squares, eight pawns.'),
        show(START, 'This is how every game starts. The corner on your right is always light, and each queen stands on her own colour: the white queen on a light square, the black queen on a dark one.', { spots: 'h1 d1? d8?' }),
        ask(START, 'White always moves first. Which piece stands on **g1**?', ['A bishop', 'A knight', 'A rook'], 1, 'A knight. You will learn its strange jump soon.', { spots: 'g1' }),
      ],
      more: { coordinates: true },
    },
    {
      id: 'rook',
      title: 'The rook',
      about: 'Straight lines, as far as it likes.',
      steps: [
        show('8/8/8/8/3R4/8/8/8', 'The **rook** moves in straight lines: forwards, backwards and sideways, as far as the way is free.', { arrows: 'd4d8 d4d1 d4a4 d4h4' }),
        collect('8/8/8/8/8/8/8/R7', 'a6', 1, 'Pick up the golden drop with your rook. Drag it, or tap the rook and then the square.', 'One straight move is all it took.'),
        collect('8/8/8/8/2R5/8/8/8', 'c7 g7', 2, 'Two drops this time. Two moves are enough.', 'Up, then across.'),
        collect('8/3p4/3P4/8/8/3R4/8/8', 'd8', 3, 'A rook cannot jump over other pieces, not even its own. These two pawns are stuck, so find a way round them.', 'Around the corner, and there it is.', { spots: 'd6! d7!' }),
        collect('8/2p5/8/8/8/8/2R5/8', 'c7', 1, 'Pieces capture by moving onto an enemy piece. It is then gone for good. Capture the black pawn and take its drop.', 'Your first capture!'),
        collect('8/8/2p5/8/8/8/2R3p1/8', 'c6 g2', 3, 'Capture both black pawns. Three moves will do.', 'Both gone. The rook likes open lines.'),
      ],
    },
    {
      id: 'bishop',
      title: 'The bishop',
      about: 'Diagonals only, one colour for life.',
      steps: [
        show('8/8/8/8/3B4/8/8/8', 'The **bishop** moves along diagonals, as far as the way is free.', { arrows: 'd4a7 d4g7 d4a1 d4g1' }),
        collect('8/8/8/8/8/8/8/2B5', 'h6', 1, 'Pick up the drop.', 'Right across the board in one go.'),
        collect('8/8/8/8/8/8/8/5B2', 'c4 f7', 2, 'Two moves, two drops.', 'Zig and zag.'),
        ask('8/8/8/8/3B4/8/8/8', 'This bishop stands on a dark square. Can it ever reach a light one?', ['Yes, in two moves', 'No, never'], 1, 'Never. Each bishop keeps its colour for the whole game, which is why having both of them is so useful.'),
        collect('8/8/8/8/8/8/8/2B2B2', 'd2 e2 h6 h5', 4, 'Here are both your bishops. Each drop belongs to one of them. Four moves are enough.', 'One bishop for the light squares, one for the dark.'),
      ],
    },
    {
      id: 'queen',
      title: 'The queen',
      about: 'A rook and a bishop in one.',
      steps: [
        show('8/8/8/8/3Q4/8/8/8', 'The **queen** moves like a rook or like a bishop, whichever she prefers. She is by far the strongest piece.', { arrows: 'd4d8 d4d1 d4a4 d4h4 d4a7 d4h8 d4a1 d4g1' }),
        collect('8/8/8/8/8/8/8/3Q4', 'd7 h3', 2, 'Two drops: one straight, one diagonal.', 'She can do both.'),
        collect('8/8/8/8/8/8/8/Q7', 'h8 h1 a8', 3, 'Three corners in three moves.', 'No corner is safe from her.'),
        collect('8/1p4p1/8/8/8/8/1p4p1/Q7', 'b2 g7 b7 g2', 4, 'Capture all four pawns. A capture every move!', 'Greedy, and very good at it.'),
      ],
    },
    {
      id: 'king',
      title: 'The king',
      about: 'Slow, but the whole game is about him.',
      steps: [
        show('8/8/8/8/3K4/8/8/8', 'The **king** moves one square in any direction. Lose him and you lose the game, so he needs looking after.', { arrows: 'd4d5 d4e5 d4e4 d4e3 d4d3 d4c3 d4c4 d4c5' }),
        collect('8/8/8/8/8/8/8/4K3', 'e2 f3', 2, 'Take a short walk.', 'One step at a time.'),
        show('8/8/8/3r4/8/2K5/8/8', 'A king may never step onto a square that an enemy piece attacks. This rook attacks the whole d-file, so your king cannot cross it.', { spots: 'd4! d3! d2! d1! d6! d7! d8!' }),
        tap('8/8/8/3r4/8/2K5/8/8', 'b2 b3 b4 c2 c4', 'Tap every square this king **can** move to.', 'Five squares. The other three belong to the rook.', { proof: 'moves c3' }),
        ask('8/8/8/3k4/8/3K4/8/8', 'Can the white king move to d4?', ['Yes', 'No, the black king attacks it'], 1, 'Two kings can never stand next to each other, because each would be walking into the other.', { proof: 'illegal Kd4', spots: 'd4!' }),
      ],
    },
    {
      id: 'knight',
      title: 'The knight',
      about: 'The only piece that jumps.',
      steps: [
        show('8/8/8/8/3N4/8/8/8', 'The **knight** moves in an L: two squares straight and one to the side. It always lands on the other colour.', { arrows: 'd4e6 d4c6 d4f5 d4b5 d4f3 d4b3 d4e2 d4c2' }),
        tap('8/8/8/8/4N3/8/8/8', 'd6 f6 c5 g5 c3 g3 d2 f2', 'Tap all the squares this knight can jump to.', 'Eight jumps from the middle.', { proof: 'moves e4' }),
        tap('8/8/8/8/8/8/8/N7', 'b3 c2', 'And from the corner?', 'Only two. Knights hate corners.', { proof: 'moves a1' }),
        collect('8/8/8/8/8/8/8/6N1', 'f3 e5', 2, 'Pick up the drops.', 'Hop, hop.'),
        collect('8/8/8/8/8/PPP5/NPP5/RBQ5', 'b4 d5', 2, 'It can jump over anything. Even this crowd is no problem.', 'Nobody else could have left that corner.'),
        collect('8/8/8/8/8/8/8/N7', 'b2', 4, 'The square next door can be the hardest to reach. It takes four jumps. Can you find them?', 'So close, yet four jumps away.'),
      ],
    },
    {
      id: 'pawn',
      title: 'The pawn',
      about: 'Small, stubborn and full of dreams.',
      steps: [
        show('8/8/8/8/8/8/4P3/8', 'The **pawn** only walks forward, one square at a time. From its first square it may also take two steps at once.', { arrows: 'e2e3 e2e4' }),
        collect('8/8/8/8/8/8/4P3/8', 'e4 e5', 2, 'Two moves, two drops.', 'A double step to start, then one at a time.'),
        show('8/8/8/3p1p2/4P3/8/8/8', 'It captures differently: one square **diagonally** forward. It can never capture straight ahead.', { arrows: 'e4d5! e4f5!' }),
        collect('8/8/2p5/3p4/4P3/8/8/8', 'd5 c6', 2, 'Capture both pawns.', 'Sideways only when there is something to take.'),
        ask('8/8/8/4p3/4P3/8/8/8', 'It is White\'s move. What can the white pawn do?', ['Capture the black pawn', 'Go around it', 'Nothing at all'], 2, 'Nothing. It cannot capture straight ahead, and there is nothing to take diagonally. Both pawns are stuck.', { proof: 'illegal exd5; illegal e5' }),
        collect('8/8/8/2p5/1p1p4/2P5/8/8', 'd4 c5', 2, 'Which way? Pick up both drops.', 'One pawn, two captures.'),
      ],
    },
    {
      id: 'promotion',
      title: 'A pawn becomes a queen',
      about: 'What happens at the end of the road.',
      steps: [
        show('8/4P3/8/8/8/8/8/8', 'A pawn that reaches the far end turns into a queen, rook, bishop or knight, whatever you like. This is called **promotion**. You can have as many queens as you have pawns.', { arrows: 'e7e8' }),
        collect('8/P7/8/8/8/8/8/8', 'a8 h1', 2, 'Promote the pawn, then use your new piece to get the other drop.', 'From the smallest piece to the strongest.'),
        collect('3r4/4P3/8/8/8/8/8/8', 'd8', 1, 'It can also promote while capturing.', 'A rook captured and a queen made, all in one move.'),
        find('8/1P3k2/8/8/8/8/6K1/3n4', 'b8=Q', 'In a real game, a new queen usually decides everything. Make one.', 'A queen against a knight. You will learn how to finish such games soon.', { told: true }),
        ask('8/8/8/8/8/8/8/8', 'Can you have two queens at the same time?', ['Yes', 'No, only one'], 0, 'Yes. In theory even nine.'),
      ],
    },
  ],
}
