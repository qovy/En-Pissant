import { ask, find, show, tap } from '../build'
import type { Section } from '../types'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq'

export const openings: Section = {
  id: 'openings',
  title: 'Openings',
  about: 'Good starts, and why they are good.',
  lessons: [
    {
      id: 'center',
      title: 'Fighting for the centre',
      about: 'Why everybody starts in the middle.',
      steps: [
        tap(START, 'd4 d5 e4 e5', 'Tap the four squares in the middle.', 'Whoever controls them can reach every corner of the board faster.'),
        find(START, 'e4', 'Take your share with the king\'s pawn, two squares.', 'It also opens the way for the bishop and the queen.', { told: true }),
        find(START, 'd4 d5 c4', 'Or start with the queen\'s pawn, and offer the c-pawn on the next move.', 'You have just played the **Queen\'s Gambit**. The c-pawn wants to pull Black\'s pawn out of the centre.', { told: true, hint: 'First d4, then c4.' }),
        ask('rnbqkbnr/pppp1ppp/8/4p3/3PP3/8/PPP2PPP/RNBQKBNR b KQkq', 'Black takes on d4. Should White take back with the queen at once?', ['Yes, she looks great there', 'Usually not, a knight will chase her'], 1, 'After exd4 and Qxd4, Black plays Nc6 and gains a move.', { side: 'w', proof: 'legal exd4' }),
        ask('rnbqkbnr/pppppppp/8/8/8/N7/PPPPPPPP/R1BQKBNR b KQkq', 'White began with the knight to a3. What is wrong with it?', ['It is illegal', 'It is far from the centre'], 1, 'A knight on the rim is dim. From c3 it would look at d5 and e4.', { side: 'w' }),
      ],
      more: { opening: 'italian' },
    },
    {
      id: 'italian',
      title: 'The Italian Game',
      about: 'The most natural opening of all.',
      steps: [
        find(START, 'e4 e5 Nf3 Nc6 Bc4', 'Three moves: king\'s pawn two squares, knight to f3, bishop to c4.', 'Pawn in the centre, two pieces out, ready to castle, and the bishop looks at f7.', { told: true, hint: 'e4, then Nf3, then Bc4.' }),
        tap('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq', 'f7', 'Tap the black pawn that only the king protects and that your bishop is aiming at.', 'The weakest point in Black\'s camp.', { side: 'w' }),
        find('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq', 'c3', 'Black copied you with the bishop to c5. Prepare a big centre: which small pawn move supports d4?', 'Next comes d4, hitting the bishop.', { told: true, hint: 'The c-pawn, one step.' }),
        find('r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq', 'd5', 'You are Black. White attacks f7 twice. Close the bishop\'s line with the d-pawn. It is a gift.', 'The best answer. You give a pawn and get quick development.', { told: true, hint: 'The d-pawn, two squares.' }),
        ask('r1bqkb1r/ppp2ppp/2n2n2/3Pp1N1/2B5/8/PPPP1PPP/RNBQK2R b KQkq', 'White took on d5. Taking back with the knight looks normal. Is it?', ['Yes, no problem', 'Risky: the knight can take on f7'], 1, 'Nxf7 drags the king into the middle: the **Fried Liver Attack**. Black does better with Na5, chasing the bishop.', { proof: 'best Na5' }),
      ],
      more: { opening: 'italian' },
    },
    {
      id: 'spanish',
      title: 'The Spanish',
      about: 'Five hundred years old, still the main road.',
      steps: [
        find(START, 'e4 e5 Nf3 Nc6 Bb5', 'Like the Italian, but on move three the bishop goes one step further, to b5.', 'It attacks the knight that protects e5. This is also called the **Ruy Lopez**, after a Spanish priest.', { told: true, hint: 'e4, Nf3, Bb5.' }),
        ask('r1bqkbnr/1ppp1ppp/p1B5/4p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq', 'White took the knight, and now e5 is unprotected. After dxc6, can White win the pawn with Nxe5?', ['Yes, for free', 'No, Black gets it back'], 1, 'Black plays Qd4 and attacks the knight and the pawn on e4 at the same time. A queen fork!', { side: 'w', proof: 'best dxc6' }),
        find('r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq', 'Ba4', 'Black asks your bishop what it wants. Step back, but keep looking at the knight.', 'The bishop keeps the pressure.', { told: true, hint: 'Back to a4.' }),
        find('r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R w KQkq', 'O-O', 'Black attacks your pawn on e4. You can ignore that for a moment.', 'If Black takes on e4, the rook comes to e1 and wins the pawn back.', { told: true, hint: 'Castle.' }),
      ],
      more: { opening: 'spanish' },
    },
    {
      id: 'queens-gambit',
      title: 'The Queen\'s Gambit',
      about: 'A gambit that is not really one.',
      steps: [
        show('rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq', 'White offers a wing pawn to win the centre. Black can take it or hold the centre with e6 or c6.', { side: 'w', arrows: 'c4d5!' }),
        find('rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq', 'e3', 'Black took. Open your bishop\'s diagonal and win the pawn back.', 'The bishop takes on c4 next, and you have the better centre.', { told: true, hint: 'The e-pawn, one step.' }),
        ask('rnbqkbnr/p1p1pppp/8/1p6/2pP4/4P3/PP3PPP/RNBQKBNR w KQkq', 'Black tries to hold on to the pawn with b5. What is the way to break it?', ['a4, attack the chain', 'Give up on the pawn'], 0, 'If Black supports it with c6, trade on b5 and play Qf3, and the rook on a8 is in trouble.', { proof: 'best a4' }),
        find('rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq', 'Bg5', 'Black declined with e6. Pin the knight that protects d5.', 'Every piece works on d5. That is the whole plan.', { told: true, hint: 'Your dark-squared bishop.' }),
        ask('r1bqkb1r/pppn1ppp/4pn2/3p2B1/2PP4/2N5/PP2PPPP/R2QKBNR w KQkq', 'The knight on f6 is pinned. Can you win the pawn on d5 with cxd5 exd5 Nxd5?', ['Yes', 'No, it is a famous trap'], 1, 'Black takes the knight, gives up the queen, and gets her back with Bb4 check. White ends up a piece down.'),
      ],
      more: { opening: 'queens-gambit' },
    },
    {
      id: 'london',
      title: 'The London System',
      about: 'The same good moves against almost anything.',
      steps: [
        show('rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/4PN2/PPP2PPP/RN1QKB1R b KQkq', 'Pawns on d4 and e3, bishop to f4 **before** the e-pawn closes the door. You need little theory, and you always know what to do.', { side: 'w', spots: 'd4 e3 f4 f3' }),
        find(START, 'd4 d5 Bf4 Nf6 e3', 'd4 first, then the bishop, then the small pawn move.', 'If you had played e3 first, the bishop would be locked in.', { told: true, hint: 'd4, Bf4, e3.' }),
        find('rnbqkb1r/pp2pppp/5n2/2pp4/3P1B2/4PN2/PPP2PPP/RN1QKB1R w KQkq', 'c3', 'Black attacks your centre. Support d4 with a pawn.', 'The famous London triangle: c3, d4, e3.', { told: true, hint: 'The c-pawn.' }),
        ask('rnbqk2r/pp3ppp/3bpn2/2pp4/3P1B2/2P1PN2/PP3PPP/RN1QKB1R w KQkq', 'Black offers to trade bishops. A good plan for White?', ['Bg3, and only take back if Black takes', 'Move the bishop back to c1'], 0, 'On g3 the bishop stays active. If Black takes, the h-file opens for your rook.', { proof: 'best Bg3' }),
      ],
      more: { opening: 'london' },
    },
    {
      id: 'sicilian',
      title: 'The Sicilian',
      about: 'Black fights back from move one.',
      steps: [
        show('rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq', 'Instead of copying White, Black attacks d4 from the side. It is the most popular answer to e4 among strong players.', { side: 'b', arrows: 'c5d4!' }),
        find('rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq', 'Nf3 d6 d4 cxd4 Nxd4', 'You are White. Bring the knight, then open the centre, then take back.', 'You are ahead in development. Black has an extra pawn in the centre. Both sides are happy.', { told: true, hint: 'Nf3, d4, Nxd4.' }),
        tap('rnbqkb1r/pp2pppp/3p1n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq', 'd6 e7', 'White has one pawn on the d- and e-files. Tap Black\'s **two** centre pawns.', 'Two against one. In the long run that is Black\'s trump.', { side: 'b' }),
        ask('rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq', 'Which half-open file will Black\'s rook use later?', ['The c-file', 'The h-file'], 0, 'The pawn left c7, so a rook on c8 looks straight at White\'s queenside.'),
        find('rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq', 'a6', 'You are Black. Play the most famous little pawn move in chess, at the edge.', 'The **Najdorf**. It keeps White\'s pieces away from b5 and prepares b5 or e5.', { told: true, hint: 'The a-pawn, one step.' }),
      ],
      more: { opening: 'sicilian' },
    },
    {
      id: 'french-caro',
      title: 'French and Caro-Kann',
      about: 'Solid answers to e4.',
      steps: [
        find('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq', 'e6 d4 d5', 'You are Black. The **French**: e6 first, then strike with d5.', 'Solid as a rock. The price: your bishop on c8 is locked in behind e6.', { told: true, hint: 'e6, then d5.' }),
        find('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq', 'c6 d4 d5', 'The **Caro-Kann** prepares the same blow with the c-pawn.', 'Now the bishop on c8 is not locked in.', { told: true, hint: 'c6, then d5.' }),
        find('rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq', 'Bf5', 'White pushed on. Do what a French player can only dream of: get this bishop out, then play e6.', 'First the bishop, then the door.', { told: true, hint: 'The bishop from c8 to f5.' }),
        ask('rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq', 'In the French, White has pushed as well. Where should Black strike?', ['c5, at the foot of the chain', 'On the kingside with h5'], 0, 'You know this one from the lesson about pawn chains.', { proof: 'best c5' }),
      ],
      more: { opening: 'caro-kann' },
    },
    {
      id: 'against-d4',
      title: 'Answers to d4',
      about: 'Classical or wild.',
      steps: [
        show('rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq', 'The classical way: hold d5 with a pawn and develop calmly. This is the **Queen\'s Gambit Declined**, and world champions of every age have trusted it.', { side: 'b' }),
        find('rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq', 'Nf6 c4 g6 Nc3 Bg7', 'You are Black. The wild way: let White build a big centre, and aim your bishop at it. Knight to f6, pawn to g6, bishop to g7.', 'The set-up of the **King\'s Indian**. The bishop on g7 is called a **fianchetto**, Italian for little flank.', { told: true, hint: 'Nf6, g6, Bg7.' }),
        ask('rnbq1rk1/ppp1ppbp/3p1np1/8/2PPP3/2N2N2/PP3PPP/R1BQKB1R w KQ', 'White has four pawns or pieces in the centre and Black none. Is Black lost?', ['Yes', 'No, Black will attack that centre'], 1, 'Next comes e5 or c5. A big centre is strong only as long as it can be held.', { side: 'b', proof: '=130' }),
        find('rnbq1rk1/ppp1ppbp/3p1np1/8/2PPP3/2N2N2/PP2BPPP/R1BQK2R b KQ', 'e5', 'Strike in the centre with the e-pawn.', 'If White wins a pawn on e5, your knight takes the one on e4.', { told: true, hint: 'Two squares.' }),
      ],
      more: { opening: 'kings-indian' },
    },
    {
      id: 'traps',
      title: 'Traps worth knowing',
      about: 'So that they happen to others.',
      steps: [
        find('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq', 'Qh4#', 'First the shortest game possible. You are Black, and White has made two terrible pawn moves. Punish them.', 'The **fool\'s mate**. Never open that diagonal to your own king.', { hint: 'The queen sees a diagonal.' }),
        find('r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/2N2N2/PPPP1PPP/R1BQK2R w KQkq', 'Nxe4', 'Black grabbed your pawn. Take the knight, and be ready for a fork.', 'Black plays d5 and hits bishop and knight, a neat trick to win the piece back.', { told: true, hint: 'Knight takes knight.' }),
        find('rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq', 'Nxe5 Bxd1 Bxf7+ Ke7 Nd5#', 'Black pins your knight to the queen. Ignore the pin and take on e5!', '**Légal\'s mate**, from a Paris café in the eighteenth century. The queen was only bait.', { told: true, hint: 'Knight takes e5. Then the bishop checks on f7, and the other knight finishes.' }),
        ask('rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P1b1/2N5/PPPP1PPP/R1BQK2R b KQkq', 'And if Black does not take the queen, but the knight on e5?', ['White wins a pawn', 'White has lost a piece'], 0, 'White takes the bishop on g4 with the queen. A trick must work even if they see it.', { side: 'w', proof: 'w>100' }),
      ],
      more: { puzzles: 'opening' },
    },
  ],
}
