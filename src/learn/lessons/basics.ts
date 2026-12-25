import { ask, find, show, tap } from '../build'
import type { Section } from '../types'

export const basics: Section = {
  id: 'basics',
  title: 'Your first good games',
  about: 'Stop losing pieces, start taking theirs.',
  lessons: [
    {
      id: 'free',
      title: 'Take what is free',
      about: 'The habit that wins most beginner games.',
      steps: [
        show('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R b KQkq', 'Before every move, ask two questions. **What can I take?** And **what can they take?** Most games between new players are decided by nothing else.', { side: 'w' }),
        find('r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2NP4/PPP2PPP/R1BQK1NR w KQkq', 'Qxg4', 'Something of Black\'s has no protector. Take it.', 'A whole bishop, for nothing.', { hint: 'It is attacking your queen.' }),
        find('r1bqk2r/pppp1ppp/2n5/2b1p3/4n3/2NP1N2/PPP2PPP/R1BQKB1R w KQkq', 'dxe4', 'Black took a pawn with the knight. Who protects it now?', 'Nobody did. You won a knight for a pawn.', { also: 'Nxe4', hint: 'Look at e4.' }),
        find('r2q1rk1/ppp2ppp/2np4/4p1B1/8/3P1Q2/PPP2PPP/R4RK1 w', 'Bxd8', 'What is free here?', 'The queen herself! Always look at the biggest things first.', { hint: 'Follow your bishop\'s diagonal.' }),
        find('r1bqkbnr/1ppp1ppp/p1B5/4p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq', 'dxc6', 'White has just taken your knight. What now?', 'Take back, and you are even: a bishop for a knight.', { also: 'bxc6', hint: 'Something of yours can take the bishop.' }),
        tap('r4rk1/pp3ppp/2n1b3/3q4/8/2P2N2/P1Q2PPP/R4RK1 w', 'b7', 'Pieces without a protector are targets, even when nothing attacks them yet. Tap the only black pawn or piece that nobody protects.', 'The pawn on b7. Remember where such targets are, and look for a way to hit them.', { proof: 'loose b' }),
      ],
    },
    {
      id: 'counting',
      title: 'Count before you capture',
      about: 'Attackers against defenders.',
      steps: [
        show('4k3/8/4p3/3p4/8/2N5/8/3RK3', 'Two white pieces attack d5, and one pawn defends it. More attackers than defenders is a good sign, but what the pieces are **worth** matters too.', { arrows: 'c3d5 d1d5 e6d5!' }),
        ask('rn2k2r/4bppp/p3p3/3p4/8/2N5/PP2BPPP/3R1RK1 w kq', 'You attack d5 twice, and one pawn defends it. Is Nxd5 good?', ['Yes, it wins a pawn', 'No, it costs a knight for two pawns'], 1, 'After Nxd5 exd5 Rxd5 you have two pawns for a knight: 2 for 3. Not good.', { proof: 'bad Nxd5' }),
        find('4k3/5ppp/3n4/8/4p3/3P1N2/5PPP/4K3 w', 'dxe4', 'Black\'s pawn attacks your knight. Get rid of it.', 'A pawn for a pawn, and the knight is safe. When something cheap attacks something dear, act at once.', { told: true, hint: 'You only have one thing that can take.' }),
        ask('3rk3/3r1ppp/8/3p4/8/8/3R1PPP/3R2K1 w', 'Two rooks attack d5, two rooks defend it. Can you win the pawn?', ['Yes', 'No'], 1, 'No. You need **more** attackers than there are defenders. After Rxd5 Rxd5 Rxd5 Rxd5 you have lost a rook.', { proof: 'bad Rxd5' }),
        find('3rk3/5ppp/b7/3p4/8/2N5/5PPP/3R2K1 w', 'Nxd5', 'Two attackers, one defender. Win the pawn, and pick the right piece to take it.', 'If the rook takes back, so does yours. Count, then capture.', { told: true, also: 'Rxd5', hint: 'The rook on d8 is the only defender.' }),
      ],
    },
    {
      id: 'saving',
      title: 'Saving a piece under attack',
      about: 'Five ways to answer a threat.',
      steps: [
        show('4k3/8/8/3b4/8/8/5PPP/5RK1 w', 'When a piece is attacked you can **move** it, **protect** it, **block** the attack, **capture** the attacker, or **counterattack** something bigger.'),
        find('3r2k1/5ppp/8/8/3N4/8/PP3PPP/4R1K1 w', 'Nc6', 'Your knight is attacked by the rook. Do not just run: jump to a square where it attacks the rook.', 'Now it is the rook that has to run.', { told: true, hint: 'From c6 it looks at d8.' }),
        find('r5k1/5ppp/8/8/8/2N5/P4PPP/6K1 w', 'Nb1', 'Your a-pawn is attacked. Protect it by moving the knight.', 'It looks passive, but it holds. The pawn is safe.', { told: true }),
        find('6k1/1b3ppp/8/8/8/5N2/5P1P/4R1K1 w', 'Re3', 'The bishop attacks your knight. Protect the knight with your rook.', 'If the bishop takes, the rook takes back.', { told: true }),
      ],
    },
    {
      id: 'opening-rules',
      title: 'How to start a game',
      about: 'Centre, pieces, king.',
      steps: [
        show('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq', 'Three things matter in the first ten moves. **Take the centre** with a pawn or two, **bring out your knights and bishops**, and **castle** early.', { spots: 'd4 e4 d5 e5' }),
        find('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq', 'e4', 'Start with the king\'s pawn, two steps.', 'It takes a share of the centre and opens the way for your bishop and your queen.', { told: true }),
        find('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq', 'Nf3', 'Black answered in kind. Bring out the knight that attacks e5.', 'A new piece in the game, and a threat with it.', { told: true }),
        find('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq', 'Bc4', 'Black protected the pawn. Now your bishop: aim it at f7, the weakest point near the black king.', 'Only the king himself protects f7.', { told: true, arrows: 'c4f7?' }),
        find('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq', 'O-O', 'Both sides have brought out two pieces. Get your king to safety.', 'Four good moves, and you are ready to play. You have just learnt the start of the Italian Game.', { told: true }),
        ask('rnb1kbnr/pppp1ppp/8/4p3/4P2q/2N5/PPPP1PPP/R1BQKBNR w KQkq', 'Black brought the queen out on move two. What is wrong with that?', ['It is against the rules', 'She can be attacked while you bring out pieces', 'Nothing, it is best'], 1, 'Every time you chase her with a new piece, you gain a move.', { proof: 'legal Nf3' }),
      ],
      more: { opening: 'italian' },
    },
    {
      id: 'scholar',
      title: 'Stopping the four-move mate',
      about: 'Never fall for it again.',
      steps: [
        show('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq', 'White\'s queen and bishop both aim at f7. The threat is checkmate next move.', { arrows: 'h5f7! c4f7!' }),
        ask('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq', 'Black plays the natural knight move to f6, attacking the queen. Good idea?', ['Yes', 'No, it loses at once'], 1, 'Qxf7 is checkmate. The threat has to be answered first.', { proof: 'bad Nf6' }),
        find('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq', 'g6', 'Stop the mate, and attack the queen at the same time.', 'The queen has to move, and you have gained time.', { also: 'Qe7 Qf6', wrong: { Nf6: 'Then Qxf7 is checkmate.' }, hint: 'A pawn can do both jobs.' }),
        find('r1bqkbnr/pppp1p1p/2n3p1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq', 'Nf6', 'She moves to f3 and threatens f7 again. Now block her with a knight.', 'A developed knight, a protected king, and White\'s queen stands where a knight would like to be.', { also: 'Qf6 f5 Qe7', hint: 'Now the knight move is safe.' }),
      ],
    },
    {
      id: 'ladder',
      title: 'The ladder mate',
      about: 'Two rooks and a lonely king.',
      steps: [
        show('8/8/8/4k3/8/8/R7/1R4K1 w', 'Two rooks can push a king to the edge without any help. One rook holds a rank like a fence while the other gives check from the next one.'),
        find('8/8/8/4k3/8/8/R7/1R4K1 w', 'Ra4', 'Build the first fence: keep the king above the fourth rank.', 'He cannot come down any more.', { told: true, spots: 'a4 b4 c4 d4 e4 f4 g4 h4' }),
        find('8/8/8/3k4/R7/8/8/1R4K1 w', 'Rb5+', 'The other rook climbs over with check.', 'He has to step back. Up the ladder you go.', { told: true }),
        find('8/8/2k5/1R6/R7/8/8/6K1 w', 'Rh5', 'He attacks your rook. Swing it to the far side, on the same rank.', 'Same fence, safe distance.', { told: true }),
        find('8/3k4/8/7R/R7/8/8/6K1 w', 'Ra6', 'The king went to d7. Build the next fence.', 'Now only two ranks are left for him.', { told: true }),
        find('3k4/8/R7/7R/8/8/8/6K1 w', 'Rh7 Ke8 Ra8#', 'Finish it: two moves to checkmate.', 'The ladder mate. You will use this one for the rest of your life.', { hint: 'First take the seventh rank.', also: 'Ra7' }),
      ],
      more: { endgame: 'two-rooks' },
    },
    {
      id: 'plan',
      title: 'What to do when nothing happens',
      about: 'A simple checklist for quiet moves.',
      steps: [
        show('r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w', 'No captures, no threats. Now what? Find your **laziest piece** and give it a job.'),
        find('r2q1rk1/ppp2ppp/2npbn2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w', 'Bg5', 'Your bishop on c1 has not moved yet. Put it where it pins the knight to the queen.', 'From sleeping to annoying in one move.', { told: true }),
        find('3r2k1/pp3ppp/8/8/8/8/PP3PPP/R5K1 w', 'Kf1', 'Black\'s rook controls the open file and threatens to come in on d2. Bring your king over to help.', 'In the endgame the king is a worker, not a treasure.', { told: true }),
        find('r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w', 'Rad1', 'One file is completely open, without any pawns. Take it with the rook from the corner.', 'Rooks belong on open files.', { told: true, also: 'Rfd1' }),
      ],
    },
  ],
}
