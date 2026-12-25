import { ask, find, show, tap } from '../build'
import type { Section } from '../types'

export const rules: Section = {
  id: 'rules',
  title: 'The rules of the game',
  about: 'Check, checkmate and the special moves.',
  lessons: [
    {
      id: 'check',
      title: 'Check',
      about: 'When a king is attacked.',
      steps: [
        show('4k3/8/8/8/8/8/8/K3R3 b', 'The rook attacks the black king. That is called **check**. Black has to do something about it right now. Any other move is not allowed.', { side: 'w', arrows: 'e1e8!', proof: 'check' }),
        find('6k1/5ppp/8/8/8/8/8/K2R4', 'Rd8#', 'Give check with your rook.', 'Check! And look: the king cannot escape at all. More about that in a moment.', { told: true }),
        find('4k3/8/8/8/8/8/8/K4B2', 'Bb5+', 'Give check with the bishop.', 'Check along the diagonal.', { told: true, also: 'Bb5' }),
        ask('4k3/8/3N4/8/8/8/8/4K3 b', 'Black is in check from the knight. Can Black put a piece in between?', ['Yes', 'No'], 1, 'No. A knight jumps, so nothing can stand in its way. Move the king, or capture the knight.', { side: 'w', proof: 'check' }),
      ],
    },
    {
      id: 'escape',
      title: 'Getting out of check',
      about: 'Run, block or capture.',
      steps: [
        show('4r1k1/8/8/8/8/8/3P1P2/4K3', 'There are three ways out of check: **move** the king, **block** the line, or **capture** the attacker.', { arrows: 'e8e1!' }),
        find('4r1k1/8/8/8/8/8/3P1P2/3QK3', 'Qe2', 'Block the check with your queen.', 'The queen steps in between. Not cheap, but it works.', { told: true }),
        find('6k1/8/8/8/1b6/8/3P1P2/R2QK3', 'Kf1', 'Wait, is this check at all? The bishop looks at your king, but your pawn on d2 is in the way. You are free to do as you please. Step aside with the king to f1.', 'Not in check, and now not even in line.', { told: true }),
        find('6k1/8/8/8/8/2n5/8/1R1K4', 'Kd2', 'The knight gives check and also attacks your rook. Get out of check so that you attack the knight.', 'The king steps forward and the knight is the one in trouble. It can still take your rook, but not for free.', { also: 'Kc2 Kc1', hint: 'Kings can attack too.' }),
        find('4k3/8/8/8/7b/8/3P1PP1/3QKR2', 'g3', 'Your f-pawn already stands between bishop and king. Attack the bishop with your g-pawn anyway.', 'Now the bishop has to go.', { told: true }),
        tap('4r1k1/8/8/8/8/8/3P1P2/4K3', 'd1 f1', 'You are in check. Tap the squares your king can go to.', 'Both are safe. The rook keeps the whole e-file.', { proof: 'check; moves e1' }),
      ],
    },
    {
      id: 'mate',
      title: 'Checkmate',
      about: 'How the game is won.',
      steps: [
        show('3R2k1/5ppp/8/8/8/8/8/K7 b', 'The king is in check, cannot move away, nothing can block and nothing can capture the rook. That is **checkmate**, and White wins.', { side: 'w', spots: 'g8!', arrows: 'd8g8!', proof: 'mate' }),
        find('6k1/5ppp/8/8/8/8/5PPP/4R1K1', 'Re8#', 'Now you. Checkmate in one move.', 'Shut in by his own pawns.', { hint: 'The king has no way off the last rank.' }),
        find('k7/8/1K6/8/8/8/8/7R', 'Rh8#', 'Checkmate in one move. Your king already guards the way out.', 'King and rook, working together.', { hint: 'Which rank is the black king stuck on?' }),
        find('7k/8/5KQ1/8/8/8/8/8', 'Qg7#', 'Checkmate in one move. Be careful: the queen needs protection.', 'The king cannot take the queen, because yours protects her.', { also: 'Qe8# Qh5# Qh6#', hint: 'Go right up to the king.' }),
        find('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq', 'Qxf7#', 'Black forgot something. Checkmate in one move.', 'Four moves into the game and it is over. This one is called the scholar\'s mate, and you will learn to stop it too.', { hint: 'Only the king protects f7.' }),
      ],
      more: { puzzles: 'mateIn1' },
    },
    {
      id: 'castling',
      title: 'Castling',
      about: 'Two pieces, one move.',
      steps: [
        show('4k3/8/8/8/8/8/5PPP/4K2R w K', 'Once per game you may move two pieces at once. The king goes **two squares** towards a rook, and the rook hops over to his other side. This is **castling**.', { arrows: 'e1g1 h1f1?' }),
        find('4k3/8/8/8/8/8/5PPP/4K2R w K', 'O-O', 'Castle: move your king two squares to the right.', 'The king is tucked away and the rook joins the game.', { told: true }),
        find('4k3/8/8/8/8/8/PPP5/R3K3 w Q', 'O-O-O', 'It works on the other side too. The king still moves two squares.', 'The long way, but the same idea.', { told: true }),
        show('4k3/8/8/8/8/8/5PPP/R3K2R w KQ', 'There are a few conditions. Neither the king nor that rook may have moved before, and there must be nothing between them.', {}),
        ask('4k3/8/5r2/8/8/8/6PP/4K2R w K', 'The black rook attacks f1, the square your king would pass over. Can you castle?', ['Yes', 'No'], 1, 'No. You may not castle out of check, into check, or over an attacked square.', { arrows: 'f6f1!', proof: 'illegal O-O' }),
        ask('4k3/8/7r/8/8/8/5PP1/4K2R w K', 'This time it is your rook that is attacked. Can you castle?', ['Yes', 'No'], 0, 'Yes. Only the king\'s own path has to be safe.', { arrows: 'h6h1!', proof: 'legal O-O' }),
      ],
    },
    {
      id: 'en-passant',
      title: 'En passant',
      about: 'The rule nobody believes at first.',
      steps: [
        show('4k3/5p2/8/4P3/8/8/8/4K3 b', 'A pawn may take two steps at first. But what if it uses that to sneak past an enemy pawn?', { side: 'w', arrows: 'f7f5' }),
        find('4k3/5p2/8/4P3/8/8/8/4K3 b', 'f5 exf6', 'Black tries to slip by. Capture the pawn as if it had only moved one square.', 'That is **en passant**, French for "in passing". The pawn vanishes from f5 although you landed on f6.', { lead: true, told: true, hint: 'Move your pawn diagonally to f6, behind the black one.' }),
        show('4k3/8/8/4Pp2/8/8/8/4K3', 'You can only do it on the very next move. If you play something else first, the chance is gone.', { arrows: 'e5f6?' }),
        find('4k3/8/8/8/1p6/8/P7/4K3 w', 'a4 bxa3', 'Now from the other side. White slips past. Do not let that happen.', 'And here it is even the right move. The app might be named after it.', { lead: true, side: 'b', hint: 'Capture behind the pawn.' }),
      ],
      more: { puzzles: 'enPassant' },
    },
    {
      id: 'draws',
      title: 'Stalemate and other draws',
      about: 'When nobody wins.',
      steps: [
        show('k7/8/1Q6/8/8/8/8/K7 b', 'Black to move. The king is **not** in check, but he has no legal move at all. This is **stalemate**, and the game is a draw. All that work for half a point!', { side: 'w', spots: 'a8 a7! b7! b8!', proof: 'stalemate' }),
        ask('7k/5Q2/8/8/8/8/8/K7 b', 'It is Black\'s move. What is this?', ['Checkmate', 'Stalemate', 'Neither'], 1, 'Stalemate. The queen covers every square around the king, but does not attack him.', { side: 'w', proof: 'stalemate' }),
        ask('7k/6Q1/5K2/8/8/8/8/8 b', 'And this?', ['Checkmate', 'Stalemate', 'Neither'], 0, 'Checkmate. The king is attacked, and the queen is protected.', { side: 'w', proof: 'mate' }),
        tap('7k/8/8/6Q1/8/8/8/K7 b', 'g7 g8', 'Black\'s king has two dangers next to him and one way out. Tap the squares the queen attacks.', 'Only h7 is left. One careless queen move and it would be stalemate.', { side: 'w' }),
        find('7k/8/5K2/8/8/8/8/6Q1', 'Qg7#', 'You are winning. Finish it, without giving stalemate.', 'Clean. Always look for one more check before you let go.', { also: 'Qh1# Qh2#', wrong: { Qg6: 'That would be stalemate! Black could not move, and it would be a draw.' }, hint: 'Your king protects g7.' }),
        show('8/8/4k3/8/8/3K1N2/8/8', 'A game is also a draw when nobody has enough left to give checkmate, such as a king and one knight, when the same position comes up three times, or when 50 moves go by without a capture or a pawn move. And players can simply agree.'),
        ask('8/8/4k3/8/8/3K1R2/8/8', 'Enough left to win?', ['Yes', 'No, a draw'], 0, 'Yes. A rook is enough, once you know how. That lesson is coming.'),
      ],
    },
    {
      id: 'value',
      title: 'What pieces are worth',
      about: 'So you know a good trade from a bad one.',
      steps: [
        show('8/8/8/8/2QRBNP1/8/8/8', 'A rough guide: a pawn is worth **1**, a knight or bishop **3**, a rook **5** and a queen **9**. The king has no price.', {}),
        ask('8/8/8/8/3r4/8/1N6/8', 'Would you give a knight for a rook?', ['Yes', 'No'], 0, 'Gladly. Three for five.'),
        find('6k1/4bppp/2p5/3r4/8/2N5/5PPP/3R2K1', 'Nxd5', 'Knight or rook: which one should take on d5? The pawn will take back.', 'Always capture with the cheaper piece. You give 3 and get 5, and then your rook takes the pawn as well.', { wrong: { Rxd5: 'That wins the rook, but the pawn then takes yours. Use something cheaper.' }, hint: 'The pawn will take back. What do you want to lose?' }),
        ask('4k3/3p1ppp/2n5/8/8/8/5PPP/2R1K3 w', 'The knight on c6 is protected by the pawn. Should the rook take it?', ['Yes', 'No'], 1, 'No. You would win 3 and lose 5.', { arrows: 'c1c6? d7c6!', proof: 'bad Rxc6' }),
        find('4k3/8/2p5/3q4/4P3/8/8/4K3', 'exd5', 'The queen is protected. Take her anyway?', 'Of course. A pawn for a queen is the best trade there is.', { hint: 'One for nine.' }),
        ask('r3k3/8/8/8/8/8/8/RN2K3', 'Who has more?', ['White', 'Black', 'The same'], 0, 'The rooks cancel out, and White has a knight on top.', { proof: 'w>150' }),
      ],
    },
  ],
}
