import { ask, find, real, show } from '../build'
import type { Section } from '../types'

export const advanced: Section = {
  id: 'advanced',
  title: 'Advanced',
  about: 'Thinking like a strong player.',
  lessons: [
    {
      id: 'candidates',
      title: 'Candidate moves',
      about: 'A way to think that never gets lost.',
      steps: [
        show('r4rk1/pp3ppp/2n1b3/3q4/3P4/4BN2/PP3PPP/R2Q1RK1 w', 'Strong players do not calculate everything. They first pick two or three **candidates**, then look at each one once, and only then decide. Jumping back and forth is what costs time and games.'),
        show('6k1/5ppp/8/8/8/8/5PPP/6K1', 'A good order for finding candidates: **checks**, **captures**, **threats**, and then improving moves. And before you play: is it safe? Ten seconds that save hundreds of games.'),
        real('2r1b1k1/pp2p3/2p1P1p1/7p/3QP3/2P3qP/P5B1/5RK1 b', 'c5 Rf8+ Kxf8 Qh8#', 'Find the candidates. There are only a few checks.', 'One check, one capture, one mate.', 'Which check forces the king to move?'),
        real('5rk1/pp3bp1/1q1r2p1/5N2/2p5/P1Q5/2P4P/K4RR1 b', 'Rf6 Ne7+ Kh7 Qh3#', 'Again: list the checks, look at each one.', 'The knight check left Black exactly one move.', 'After which check is there only one answer?'),
        real('6k1/p6p/6p1/6P1/2PQ4/P5KP/4p1P1/4r3 w', 'Kf3 Rd1 Qxa7 e1=Q', 'You are Black. Checks do not work this time, so look for threats.', 'A threat can be stronger than a check. The pawn could not be stopped.', 'Your pawn is one step away. What is in its way?'),
      ],
      more: { puzzles: 'sacrifice' },
    },
    {
      id: 'calculation',
      title: 'Seeing three moves ahead',
      about: 'Train your inner board.',
      steps: [
        show('6k1/5ppp/8/8/8/8/5PPP/6K1', 'Calculation is a muscle. Do not move the pieces, not even with your eyes on the arrows: say the moves in your head, then look at the final picture and ask **who is attacking what now?**'),
        real('1r3r1k/5Npp/p7/3Q4/8/4P3/1q3PPP/3R2K1 b', 'Kg8 Nh6+ Kh8 Qg8+ Rxg8 Nf7#', 'You know this pattern. Play the whole line in your head before you touch a piece.', 'Three moves, no surprises.', 'Smothered mate.'),
        real('8/8/k3NR2/3p3p/2p5/1r6/8/3K4 b', 'c3 Nc5+ Kb5 Nxb3', 'Two moves ahead.', 'You saw the rook fall before you gave check.', 'Double check.'),
        ask('6k1/5ppp/8/b7/8/8/3r1PPP/1R4K1 w', 'In your head: rook to b8, check. Is it checkmate?', ['Yes', 'No, a piece can block'], 1, 'Black\'s rook or bishop drops back to d8, each protecting the other. Before you shout checkmate, look for the block.', { proof: 'legal Rb8' }),
      ],
      more: { puzzles: 'mateIn3' },
    },
    {
      id: 'zugzwang',
      title: 'Zugzwang',
      about: 'When having to move is a punishment.',
      steps: [
        show('8/8/8/8/8/1k6/1p6/1K6 w', 'German for **compulsion to move**. White is not in check here, but has no move, and that is a draw. Often it is worse: every move loses something.', { proof: 'stalemate' }),
        find('1k6/8/K7/1P6/8/8/8/8 w', 'Kb6', 'If you push the pawn now, it ends in a draw. Put Black in zugzwang instead.', 'He must step aside, left or right, and your king escorts the pawn from the other side. Winning the opposition is a zugzwang too.', { hint: 'Stand opposite him.' }),
        real('8/8/5pp1/8/5k2/5P1P/8/5K2 w', 'Kf2 g5 Ke2 Kg3', 'You are Black. A quiet king move puts White in trouble.', 'Whatever White does, something falls.', 'Go where the white king cannot chase you away.'),
        ask('8/8/8/4pK2/3kP3/8/8/8 w', 'Each king attacks the other side\'s pawn. White is to move. Good or bad?', ['Bad for White', 'Good for White'], 0, 'White\'s king has to let go of e4 and loses the game. With Black to move it would be exactly the other way round.', { proof: 'b>200' }),
      ],
      more: { puzzles: 'zugzwang' },
    },
    {
      id: 'triangulation',
      title: 'Triangulation',
      about: 'Losing a move on purpose.',
      steps: [
        show('3k4/8/3K4/2P5/8/8/8/8 b', 'Sometimes you have exactly the position you want, but it is the wrong side\'s turn. Then your king takes **three** steps to a place he could reach in **two**, and the turn has changed.', { side: 'w' }),
        find('2k5/8/p1K5/P1P5/8/8/8/8 w', 'Kd5 Kc7 Kc4 Kd8 Kd4 Kc8 Kd5 Kc7 c6', 'With Black to move you would win at once. So walk a triangle: d5, c4, d4, d5.', 'Black could not follow, because your king had more squares to choose from.', { told: true, hint: 'Kd5, Kc4, Kd4, Kd5, then the pawn.' }),
        find('8/2k5/2P5/p7/P1K5/8/8/8 w', 'Kb5', 'Now finish: step to b5 and go for the pawn on a5.', 'The rest is easy.', { told: true, hint: 'Towards the a-pawn.' }),
      ],
      more: { endgame: 'king-pawn' },
    },
    {
      id: 'exchange-sacrifice',
      title: 'The exchange sacrifice',
      about: 'A rook for a knight, on purpose.',
      steps: [
        show('6k1/5ppp/8/3N4/4P3/8/5PPP/3r2K1', 'A rook is worth more than a knight or bishop. **On average.** On a closed board, or when your minor piece sits on a dream square, it can be the other way round. Giving a rook for a minor piece is called **sacrificing the exchange**.'),
        real('8/4k1pp/B4p2/1p2p3/1rb3P1/4P2P/5P2/R5K1 b', 'Ra4 Rxa4 bxa4 Bxc4', 'First a small one: trade rooks to win a piece. Remember which pieces are really doing work.', 'It is never about points alone, but about what is left on the board.', 'Rooks first.'),
        real('8/1k6/1pp2pr1/8/1PR2Q2/5nrP/4R1P1/6K1 w', 'Kh1 Rxh3+ gxh3 Rg1#', 'Now for real. You are Black.', 'Two pieces near the king were worth more than any count of points.', 'Open the g-file.'),
        ask('r4rk1/pp3ppp/8/8/8/2n5/PP3PPP/R4RK1 w', 'You can take a knight on c3 with a pawn, or leave it. Points?', ['Take it, it is free', 'Ignore it'], 0, 'Do not overthink. If something is really free, take it.', { proof: 'best bxc3' }),
      ],
      more: { puzzles: 'sacrifice' },
    },
    {
      id: 'greek-gift',
      title: 'The Greek gift',
      about: 'Bishop takes h7, and the storm begins.',
      steps: [
        show('r1bq1rk1/pppn1ppp/2n1p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ', 'The best known sacrifice of all. You need: a bishop looking at h7, a knight that can jump to g5, a queen that can reach h5, and **no** black knight on f6.', { arrows: 'd3h7! f3g5 d1h5' }),
        find('r1bq1rk1/pppn1ppp/2n1p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ', 'Bxh7+ Kxh7 Ng5+ Kg8 Qh5', 'Bishop, knight, queen. Three moves, each with a threat.', 'Mate on h7 is coming. Only giving up the queen for the knight stops it.', { hint: 'Bishop takes h7, then the knight checks.', also: '||Qd3' }),
        ask('r1bq1rk1/ppp2ppp/2n1pn2/3p4/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ', 'Same idea, but here a black knight still stands on f6. Does the gift work?', ['Yes', 'No, the knight simply takes the bishop'], 1, 'The knight on f6 guards h7 **and** h5. Chase it away first. Never play a sacrifice from memory alone.', { proof: 'bad Bxh7+' }),
        real('5r1k/4Nppp/8/p2R4/Pp2Q3/1q2P1P1/2r2PKP/8 b', 'Qb2 Qxh7+ Kxh7 Rh5#', 'And a relative: the queen herself takes on h7.', 'Same square, other pattern.', 'Remember Anastasia.'),
      ],
      more: { puzzles: 'kingsideAttack' },
    },
    {
      id: 'pawn-breaks',
      title: 'Pawn breaks and the minority attack',
      about: 'How closed positions open.',
      steps: [
        show('r4rk1/pp3ppp/2p5/3p4/3P4/4P3/PP3PPP/1R3RK1 w', 'White has two pawns on the queenside against three. Attacking with the smaller number sounds silly, but look: b4, b5, and after the trade Black is left with a weak pawn. This is the **minority attack**.', { arrows: 'b2b4 b4b5' }),
        find('r4rk1/pp3ppp/2p5/3p4/3P4/4P3/PP3PPP/1R3RK1 w', 'b4', 'Start marching.', 'The rook on b1 supports it all the way.', { told: true, hint: 'The b-pawn.' }),
        find('r4rk1/5ppp/p1p5/1p1p4/PP1P4/4P3/5PPP/1R3RK1 w', 'axb5', 'Black tried to stop you. Open a file.', 'Now your rooks have a road and Black has a weak pawn.', { told: true }),
        ask('r1bq1rk1/pp3ppp/2n1pn2/3p4/3P4/2N1PN2/PP3PPP/R1BQ1RK1 w', 'Which pawn move could open the centre for White one day?', ['e4', 'h4'], 0, 'In closed positions ask: which pawn move opens lines for **my** pieces? Then prepare it before you play it.'),
      ],
      more: { opening: 'queens-gambit' },
    },
    {
      id: 'fortress',
      title: 'The fortress',
      about: 'Holding a lost position.',
      steps: [
        show('7k/8/6K1/7P/8/8/8/3B4 b', 'You have seen one: the wrong bishop. A **fortress** is a set-up the stronger side cannot break, whatever the points say.', { side: 'b', proof: '=120' }),
        find('8/5k2/7K/7P/8/8/8/3B4 b', 'Kg8', 'You are Black. Get into your fortress before the gate closes.', 'Now nothing can happen to you.', { hint: 'The corner!' }),
        find('5k2/6P1/5K2/8/8/8/8/8 b', 'Kg8', 'You are Black. One move draws, the other loses.', 'If White protects the pawn with the king on g6, it is stalemate.', { hint: 'Step in front of the pawn.' }),
        ask('8/8/8/8/8/k7/p7/K7 w', 'White to move. Win, loss or draw?', ['Draw', 'Black wins'], 0, 'White has no legal move and is not in check. Stalemate is a fortress as well.', { side: 'b', proof: 'stalemate' }),
      ],
      more: { endgame: 'philidor' },
    },
  ],
}
