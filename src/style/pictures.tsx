import type { Color, PieceSymbol } from '../core/types'
import { boardOf, setOf, themeOf, type Look } from '../look/look'
import { dataUrl, pieceOf, setPiece, squaresCss } from '../look/paint'
import type { BoardStyle } from '../look/boards'
import { BACKGROUNDS } from '../look/themes'

export const SetPicture = ({ id, sides = ['w', 'b'] }: { id: string; sides?: Color[] }) => (
  <span className="grid grid-cols-4 bg-[#c9a35a] p-1">
    {(sides.length === 1 ? (['k', 'q', 'n', 'p'] as PieceSymbol[]).map((t) => [sides[0], t] as const) : ([['w', 'k'], ['w', 'n'], ['b', 'q'], ['b', 'p']] as [Color, PieceSymbol][])).map(([c, t]) => (
      <img key={c + t} src={setPiece(id, c, t)} alt="" className="aspect-square w-full object-contain" />
    ))}
  </span>
)

export const BoardPicture = ({ style }: { style: BoardStyle }) => (
  <span className="block" style={{ background: style.frame, padding: `${style.frameWidth * 0.9}%` }}>
    <span className="block aspect-[2]" style={{ overflow: 'hidden' }}>
      <span className="block aspect-square w-full" style={squaresCss(style, 4)} />
    </span>
  </span>
)

/** A whole style at a glance. */
export function LookPicture({ look }: { look: Look }) {
  const { tokens } = themeOf(look)
  const pattern = BACKGROUNDS[look.back]?.draw
  return (
    <span className="flex gap-2 p-2" style={{ background: tokens.ground, backgroundImage: pattern ? `url('${dataUrl(pattern(tokens))}')` : undefined }}>
      <span className="relative block aspect-square w-[62%] overflow-hidden rounded-md" style={squaresCss(boardOf(look), 4)}>
        {([['w', 'k', 0, 2], ['w', 'n', 1, 3], ['b', 'q', 2, 0], ['b', 'p', 3, 1]] as const).map(([c, t, x, y]) => (
          <img key={c + t} src={setOf(look, c, t) ? pieceOf(look, c, t) : ''} alt="" className="absolute w-1/4" style={{ left: `${x * 25}%`, top: `${y * 25}%` }} />
        ))}
      </span>
      <span className="flex flex-1 flex-col gap-1.5">
        <span className="h-3 rounded-full" style={{ background: tokens.ink }} />
        <span className="h-3 w-2/3 rounded-full" style={{ background: tokens.muted }} />
        <span className="flex-1 rounded-md" style={{ background: tokens.raised }} />
        <span className="h-5 rounded-md" style={{ background: tokens.gold }} />
      </span>
    </span>
  )
}
