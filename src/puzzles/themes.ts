export interface Theme {
  name: string
  about: string
}

/** Our own words for the themes puzzles are tagged with. */
export const THEME_GROUPS: { title: string; themes: Record<string, Theme> }[] = [
  {
    title: 'Winning pieces',
    themes: {
      fork: { name: 'Fork', about: 'One piece attacks two at once.' },
      pin: { name: 'Pin', about: 'A piece cannot move without exposing something better behind it.' },
      skewer: { name: 'Skewer', about: 'The valuable piece in front must move, and the one behind falls.' },
      discoveredAttack: { name: 'Discovered attack', about: 'One piece steps aside and another one bites.' },
      hangingPiece: { name: 'Hanging piece', about: 'Something is left without enough protection. Take it.' },
      trappedPiece: { name: 'Trapped piece', about: 'A piece has run out of safe squares.' },
      xRayAttack: { name: 'X-ray', about: 'A piece works straight through another one on the same line.' },
      capturingDefender: { name: 'Remove the defender', about: 'Take the piece that was holding everything together.' },
    },
  },
  {
    title: 'Clever ideas',
    themes: {
      sacrifice: { name: 'Sacrifice', about: 'Give something up now to get more back later.' },
      deflection: { name: 'Deflection', about: 'Drag a defender away from its job.' },
      attraction: { name: 'Lure', about: 'Pull a piece onto a square where it gets into trouble.' },
      clearance: { name: 'Clearance', about: 'Get your own piece out of the way of a better idea.' },
      interference: { name: 'Interference', about: 'Drop a piece between two defenders so they lose touch.' },
      intermezzo: { name: 'In-between move', about: 'Before the obvious reply, slip in a stronger threat.' },
      collinearMove: { name: 'Stay on the line', about: 'Slide along the line shared with an enemy piece, instead of leaving it.' },
      quietMove: { name: 'Quiet move', about: 'No check and no capture, but nothing can be done about it.' },
      defensiveMove: { name: 'Defence', about: 'Find the one move that holds everything.' },
      zugzwang: { name: 'Zugzwang', about: 'Every move makes things worse, and one must be played.' },
    },
  },
  {
    title: 'Attacking the king',
    themes: {
      mateIn1: { name: 'Mate in 1', about: 'Finish the game with one move.' },
      mateIn2: { name: 'Mate in 2', about: 'Two moves to checkmate.' },
      mateIn3: { name: 'Mate in 3', about: 'Three moves to checkmate.' },
      mateIn4: { name: 'Mate in 4', about: 'Four moves to checkmate.' },
      mateIn5: { name: 'Mate in 5 or more', about: 'A long road to checkmate.' },
      exposedKing: { name: 'Exposed king', about: 'The king has few friends around it.' },
      kingsideAttack: { name: 'Kingside attack', about: 'Go for a king that castled short.' },
      queensideAttack: { name: 'Queenside attack', about: 'Go for a king that castled long.' },
      attackingF2F7: { name: 'The weak pawn: f2 and f7', about: 'Aim at the pawn only the king protects.' },
      doubleCheck: { name: 'Double check', about: 'Two pieces give check at once, so the king has to run.' },
      discoveredCheck: { name: 'Discovered check', about: 'A piece moves away and the one behind it gives check.' },
    },
  },
  {
    title: 'Checkmate patterns',
    themes: {
      backRankMate: { name: 'Back-rank mate', about: 'The king is stuck behind its own pawns.' },
      smotheredMate: { name: 'Smothered mate', about: 'A knight mates a king boxed in by its own pieces.' },
      hookMate: { name: 'Hook mate', about: 'Rook, knight and pawn hook the king together.' },
      arabianMate: { name: 'Arabian mate', about: 'Rook and knight catch the king in the corner.' },
      anastasiaMate: { name: "Anastasia's mate", about: 'A knight and a rook trap the king on the side of the board.' },
      bodenMate: { name: "Boden's mate", about: 'Two bishops cross on a king blocked by its own pieces.' },
      doubleBishopMate: { name: 'Two bishops mate', about: 'Bishops side by side rake the king.' },
      dovetailMate: { name: 'Dovetail mate', about: 'The queen mates from the next diagonal square, and the king blocks itself in.' },
      operaMate: { name: 'Opera mate', about: 'A rook mates on the back rank with a bishop behind it.' },
      morphysMate: { name: "Morphy's mate", about: 'A bishop mates while a rook shuts the file.' },
      pillsburysMate: { name: "Pillsbury's mate", about: 'A rook mates while a bishop takes the corner away.' },
      vukovicMate: { name: 'Vukovic mate', about: 'A protected rook mates and a knight covers the exits.' },
      killBoxMate: { name: 'Kill box mate', about: 'Rook and queen build a box around the king.' },
      triangleMate: { name: 'Triangle mate', about: 'Queen and rook form a triangle with the king.' },
      epauletteMate: { name: 'Epaulette mate', about: 'The king is wedged between two of its own pieces.' },
      swallowstailMate: { name: "Swallow's tail mate", about: 'The queen mates head-on and the king blocks both ways back.' },
      cornerMate: { name: 'Corner mate', about: 'A knight mates a king locked in the corner.' },
      blindSwineMate: { name: 'Blind swine mate', about: 'Two rooks feast on the seventh rank.' },
      balestraMate: { name: 'Balestra mate', about: 'A bishop mates while the queen guards the way out.' },
    },
  },
  {
    title: 'Special pawns',
    themes: {
      promotion: { name: 'Promotion', about: 'Get a pawn to the other side.' },
      advancedPawn: { name: 'Far-advanced pawn', about: 'A pawn close to promoting changes everything.' },
      underPromotion: { name: 'Underpromotion', about: 'Sometimes a queen is the wrong choice.' },
      enPassant: { name: 'En passant', about: 'The move this app is named after.' },
    },
  },
  {
    title: 'Part of the game',
    themes: {
      opening: { name: 'Opening', about: 'Tactics from the first moves.' },
      middlegame: { name: 'Middlegame', about: 'Most pieces are still on.' },
      endgame: { name: 'Endgame', about: 'Few pieces are left, and every move counts.' },
      pawnEndgame: { name: 'Pawn endgame', about: 'Only kings and pawns.' },
      rookEndgame: { name: 'Rook endgame', about: 'Rooks and pawns.' },
      knightEndgame: { name: 'Knight endgame', about: 'Knights and pawns.' },
      bishopEndgame: { name: 'Bishop endgame', about: 'Bishops and pawns.' },
      queenEndgame: { name: 'Queen endgame', about: 'Queens and pawns.' },
      queenRookEndgame: { name: 'Queen and rook endgame', about: 'Only queens, rooks and pawns.' },
    },
  },
]

export const THEMES: Record<string, Theme> = Object.assign({}, ...THEME_GROUPS.map((g) => g.themes))
export const themeNames = (keys: string[]) => keys.filter((k) => THEMES[k]).map((k) => THEMES[k].name)
