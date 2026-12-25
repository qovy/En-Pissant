import type { Color } from '../core/types'

export interface Ply {
  san: string
  note?: string
}
export interface Line {
  id: string
  title: string
  side: Color
  plies: Ply[]
}
export interface Course {
  id: string
  title: string
  side: Color
  about: string
  lines: Line[]
}

/** "e4 e5 Nf3 {Attacks the pawn.}": words in braces belong to the move before them. */
export function readPlies(text: string): Ply[] {
  const plies: Ply[] = []
  for (const m of text.matchAll(/\{([^}]*)\}|(\S+)/g)) {
    if (m[2]) plies.push({ san: m[2] })
    else plies[plies.length - 1].note = m[1]
  }
  return plies
}

const course = (id: string, title: string, side: Color, about: string, lines: [string, string][]): Course => ({
  id, title, side, about, lines: lines.map(([name, text], i) => ({ id: `${id}-${i + 1}`, title: name, side, plies: readPlies(text) })),
})

export const COURSES: Course[] = [
  course('italian', 'Italian Game', 'w', 'Natural moves, quick castling, and a bishop looking at f7.', [
    ['The quiet way', 'e4 {Takes the centre and frees two pieces.} e5 Nf3 {Develops and attacks e5.} Nc6 Bc4 {Looks straight at f7.} Bc5 {Black mirrors you.} c3 {Prepares d4 some day, and gives the bishop a way back.} Nf6 d3 {Protects e4. You are in no hurry.} d6 O-O {The king is safe.} O-O Re1 {Supports the middle.} a6 Bb3 {Steps back before anyone attacks it.} Ba7 h3 {Keeps the pin on g4 away.}'],
    ['Against the Two Knights', 'e4 e5 Nf3 Nc6 Bc4 Nf6 {Now Black attacks your e-pawn.} d3 {Protect it and keep the game calm.} Be7 O-O O-O Re1 d6 a4 {Takes space and stops b5.}'],
  ]),
  course('italian-attack', 'Italian, the wild way', 'w', 'Sharper roads from the same start. Take the centre, or take f7.', [
    ['The big centre', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 {Now or never: strike in the centre.} exd4 cxd4 {Two pawns side by side.} Bb4+ Bd2 {The simplest answer to the check.} Bxd2+ Nbxd2 d5 {Black must hit back at once.} exd5 Nxd5 Qb3 {Attacks d5 and b7 together.} Nce7 O-O O-O Rfe1 {Every piece has a job.}'],
    ['Fried Liver', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 {Two pieces attack f7.} d5 exd5 Nxd5 {Tempting, and a mistake.} Nxf7 {The knight gives itself up to drag the king out.} Kxf7 Qf3+ {King and knight are both attacked.} Ke6 {The only way to keep the knight.} Nc3 {Bring more. The knight on d5 is pinned.}'],
  ]),
  course('spanish', 'Spanish', 'w', 'Long-lasting pressure on the centre. The favourite of champions.', [
    ['The main road', 'e4 e5 Nf3 Nc6 Bb5 {Puts a question to the knight that guards e5.} a6 Ba4 {Keeps looking at the knight.} Nf6 O-O {The e-pawn can wait.} Be7 Re1 {Now it is protected.} b5 Bb3 {The bishop finds its best diagonal.} d6 c3 {Prepares d4, and a home on c2.} O-O h3 {A quiet move before the big push with d4.}'],
    ['The Berlin', 'e4 e5 Nf3 Nc6 Bb5 Nf6 {Solid, and hard to break.} O-O Nxe4 {Black takes. You get it back.} Re1 {The knight must go.} Nd6 Nxe5 {There is your pawn.} Be7 Bf1 {A funny move, but the bishop is safe here.} Nxe5 Rxe5 O-O d4 {A little more space for you.}'],
    ['The Exchange', 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 {Trade, and damage Black\'s pawns.} dxc6 O-O {Threatens to take on e5 for real now.} f6 d4 {Open the centre while you are ahead.} exd4 Nxd4 c5 Nb3 Qxd1 Rxd1 {In the endgame your pawns on the kingside are healthier.}'],
  ]),
  course('scotch', 'Scotch Game', 'w', 'Open the centre on move three and get playing.', [
    ['With knights', 'e4 e5 Nf3 Nc6 d4 {No waiting.} exd4 Nxd4 {Your knight stands beautifully.} Nf6 Nxc6 {Trade before you push.} bxc6 e5 {Chases the knight.} Qe7 Qe2 {Protects e5, and pins nothing but time.} Nd5 c4 {Chases it again.}'],
    ['With the bishop', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 {Attacks your knight.} Be3 {Protects it, and sets a small trap: the knight may move with an attack on c5.} Qf6 c3 {Holds d4 firmly.} Nge7 Bc4 {Develop and castle next.}'],
    ['The early queen', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 {Goes hunting for the e-pawn.} Nc3 {Let her have it.} Bb4 Be2 {Development matters more than a pawn.} Qxe4 Nb5 {Threatens c7.} Bxc3+ bxc3 Kd8 O-O {Black\'s king is stuck in the middle, and yours is safe.}'],
  ]),
  course('queens-gambit', 'Queen\'s Gambit', 'w', 'Offer the c-pawn, win the centre.', [
    ['Declined, with the trade', 'd4 {Takes the centre, protected by the queen.} d5 c4 {Attacks d5 from the side.} e6 Nc3 {More pressure on d5.} Nf6 cxd5 {Trade now, and Black\'s bishop gets out, but you know the pawn structure.} exd5 Bg5 {Pins the knight.} Be7 e3 {Opens the way for the other bishop.} O-O Bd3 {Looks at h7.} Nbd7 Nge2 {Leaves the f-pawn free to move.}'],
    ['Accepted', 'd4 d5 c4 dxc4 {Takes the pawn, but cannot keep it.} e3 {Opens the bishop\'s eyes on c4.} Nf6 Bxc4 {And you have it back.} e6 Nf3 c5 {Black attacks the centre.} O-O a6 Bb3 {Steps out of the way of b5.}'],
    ['The Slav', 'd4 d5 c4 c6 {Protects d5 and keeps the bishop\'s road open.} Nf3 Nf6 Nc3 dxc4 a4 {Stops b5, so the pawn on c4 is alone.} Bf5 e3 e6 Bxc4 {Home again.} Bb4 O-O {A little more centre, a little more space.}'],
  ]),
  course('london', 'London System', 'w', 'One set-up against nearly everything.', [
    ['Against d5', 'd4 d5 Bf4 {Out before the door closes.} Nf6 e3 {Now the pawns can form their triangle.} c5 c3 {Supports d4.} Nc6 Nd2 {Watches e4 and c4.} e6 Ngf3 Bd6 {Offers a trade.} Bg3 {Politely declined. If Black takes, your h-file opens.} O-O Bd3 {Aims at h7.}'],
    ['Against the fianchetto', 'd4 Nf6 Bf4 g6 {Black will put the bishop on g7.} e3 Bg7 Nf3 O-O Be2 {Modest, because d3 can be hit by e5 later.} d6 h3 {A back door for the bishop on h2.}'],
    ['The early queen', 'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6 {Looks at b2.} Qb3 {The best way: offer a trade.} c4 Qc2 {Step back. Black\'s pawns have lost their bite on d4.}'],
  ]),
  course('open-games', 'Answering e4 with e5', 'b', 'Classical chess for Black, move by move.', [
    ['Against the Italian', 'e4 e5 {Takes the same share of the centre.} Nf3 Nc6 {Protects e5.} Bc4 Bc5 {Active, and ready to castle.} c3 Nf6 {Hits e4.} d3 d6 {Solid.} O-O a6 {Makes a hole for the bishop.} a4 Ba7 {Safe before anybody attacks it.}'],
    ['Against the Spanish', 'e4 e5 Nf3 Nc6 Bb5 a6 {Asks the bishop what it wants.} Ba4 Nf6 {Attacks e4.} O-O Be7 {Prepares to castle.} Re1 b5 {Now White really threatened to take on e5.} Bb3 d6 {Protects e5.} c3 O-O h3 Na5 {Chases the strong bishop.} Bc2 c5 {Takes space in the centre.}'],
    ['When the knight jumps to g5', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 {White attacks f7 twice.} d5 {The only good way to block.} exd5 Na5 {Do not take back! Chase the bishop.} Bb5+ c6 {A pawn for quick development.} dxc6 bxc6 Be2 h6 {The knight has to go home.} Nf3 e4 {And again.}'],
    ['Against the King\'s Gambit', 'e4 e5 f4 {A gift with strings attached.} d5 {Hit back in the centre.} exd5 exf4 {Now take it.} Nf3 Nf6 {Develop, and eye d5.} Bc4 Nxd5 {The pawn comes back.} O-O Be7 {Castle next. You are doing fine.}'],
  ]),
  course('sicilian', 'Sicilian', 'b', 'Fight for the win with Black from the first move.', [
    ['The Najdorf', 'e4 c5 {Attacks d4 from the side.} Nf3 d6 {Watches e5 and frees the bishop.} d4 cxd4 {A side pawn for a centre pawn.} Nxd4 Nf6 {Hits e4.} Nc3 a6 {Keeps everything away from b5.} Be2 e5 {Takes space and chases the knight.} Nb3 Be7 O-O O-O {Solid, with play on the c-file to come.}'],
    ['Against c3', 'e4 c5 c3 {White wants d4 with a pawn behind it.} Nf6 {Attack e4 before that happens.} e5 Nd5 {The knight is well placed here.} d4 cxd4 Nf3 Nc6 cxd4 d6 {Knock on the centre.}'],
    ['The closed way', 'e4 c5 Nc3 Nc6 g3 g6 {A bishop on the long diagonal fights for d4.} Bg2 Bg7 d3 d6 f4 e6 {Slows down the storm.} Nf3 Nge7 {Leaves the f-pawn free to stop f5.}'],
  ]),
  course('french', 'French', 'b', 'Let White come, then break the centre.', [
    ['The Advance', 'e4 e6 {Prepares d5.} d4 d5 {Strike.} e5 c5 {At the foot of the chain.} c3 Nc6 {More pressure on d4.} Nf3 Qb6 {And more. She looks at b2 as well.} a3 c4 {Stops b4 and takes space on the queenside.}'],
    ['The Classical', 'e4 e6 d4 d5 Nc3 Nf6 {Attacks e4.} Bg5 Be7 {Out of the pin.} e5 Nfd7 {Back, but only to come again.} Bxe7 Qxe7 {Your bad bishops are not the problem here, theirs is gone.} f4 O-O Nf3 c5 {There it is again: attack the chain.}'],
    ['The Tarrasch', 'e4 e6 d4 d5 Nd2 {Does not block the c-pawn.} c5 {Hit the centre at once.} exd5 exd5 {Open lines for your bishops, at the price of a lonely pawn on d5.} Ngf3 Nc6 {Free and active.}'],
    ['The Exchange', 'e4 e6 d4 d5 exd5 exd5 {Your bishop is free now. Thank you!} Nf3 Nf6 Bd3 Bd6 {Everything mirrored.} O-O O-O {Level. The better player wins from here.}'],
  ]),
  course('caro-kann', 'Caro-Kann', 'b', 'As solid as the French, but the bishop gets out.', [
    ['The Advance', 'e4 c6 {Prepares d5.} d4 d5 {Strike.} e5 Bf5 {First the bishop.} Nf3 e6 {Then the door.} Be2 Nd7 {Keeps c5 in mind.} O-O Ne7 {Leaves f6 alone, since White\'s pawn guards it.}'],
    ['The Classical', 'e4 c6 d4 d5 Nc3 dxe4 {Give up the centre pawn to get active.} Nxe4 Bf5 {Develops with an attack.} Ng3 Bg6 h4 h6 {A home on h7, or the bishop is lost.} Nf3 Nd7 {Keeps the knight out of e5.} h5 Bh7'],
    ['The Exchange', 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 {Hits d4.} c3 Nf6 Bf4 Bg4 {Out, before e6.} Qb3 Qd7 {Protects b7 calmly.}'],
  ]),
  course('scandinavian', 'Scandinavian', 'b', 'Hit the centre on move one. Little to learn.', [
    ['The queen on a5', 'e4 d5 {No warm-up.} exd5 Qxd5 {She is out early, but she has a good square to go to.} Nc3 Qa5 {Here nobody bothers her for a while.} d4 Nf6 Nf3 c6 {Gives her a way home.} Bc4 Bf5 {The bishop is out before e6.}'],
    ['When White waits with the knight', 'e4 d5 exd5 Qxd5 Nf3 Nf6 {No hurry, nobody attacks the queen.} d4 Bg4 {Pins the knight.} Be2 Nc6 {Presses on d4, and you may castle long.}'],
    ['When White pushes', 'e4 d5 e5 Bf5 {The same bishop, the same square.} d4 e6 {You have a Caro-Kann with an extra move.}'],
  ]),
  course('qgd', 'Queen\'s Gambit Declined', 'b', 'The classical answer to d4.', [
    ['The main line', 'd4 d5 {Take your share.} c4 e6 {Holds d5. Solid as a wall.} Nc3 Nf6 {Develops and protects.} Bg5 Be7 {Breaks the pin.} e3 O-O Nf3 h6 {Asks the bishop.} Bh4 b6 {Your light-squared bishop will look out from b7.}'],
    ['When White trades', 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 {The bishop on c8 is free.} Bg5 Be7 e3 O-O Bd3 c6 {Holds d5 for good.}'],
    ['Against the London', 'd4 d5 Bf4 Nf6 e3 c5 {Hit the centre from the side.} c3 Nc6 Nd2 e6 Ngf3 Bd6 {Offer to trade White\'s favourite piece.} Bg3 O-O {You are at least equal.}'],
  ]),
  course('kings-indian', 'King\'s Indian', 'b', 'Let White build, then attack.', [
    ['The Classical', 'd4 Nf6 {Keeps e4 under control.} c4 g6 {Prepares the bishop.} Nc3 Bg7 {On the long diagonal.} e4 d6 {Stops e5.} Nf3 O-O Be2 e5 {Strike! If White takes, you win the e-pawn back.} O-O Nc6 {Asks the centre to decide.} d5 Ne7 {Heads for the kingside, where you will attack with f5.}'],
    ['The Sämisch', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 {A very solid centre.} O-O Be3 Nc6 {Looks at d4 before the centre closes.} Nge2 a6 {Prepares b5 on the other side of the board.}'],
    ['Against the London', 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 {Takes e5 away from White.} O-O Nbd7 {Prepares e5 with a gain of time against the bishop.}'],
  ]),
]

export const LINES = COURSES.flatMap((c) => c.lines)
export const findCourse = (id: string) => COURSES.find((c) => c.id === id)
export const courseOf = (lineId: string) => COURSES.find((c) => c.lines.some((l) => l.id === lineId))
