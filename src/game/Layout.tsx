import type { ReactNode } from 'react'

/** Phones: everything stacked, board edge to edge. Wide screens: board on the left, panel on the right. */
export function Layout(props: { board: ReactNode; top?: ReactNode; bottom?: ReactNode; panel: ReactNode; roomy?: boolean; tall?: boolean }) {
  const { board, top, bottom, panel, roomy, tall } = props
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col wide:h-full wide:flex-row wide:in-data-[panel=left]:flex-row-reverse wide:justify-center wide:gap-6 wide:px-6 wide:py-4 short:gap-3 short:px-3 short:py-1">
      <div
        // `roomy` leaves space under the board on phones for something that must stay in sight.
        className={`w-full ${roomy ? '[--board-max:max(calc(var(--room)-20.5rem),min(100vw,18rem))]' : tall ? '[--board-max:calc(var(--room)-18rem)] max-[359px]:[--board-max:calc(var(--room)-18.5rem)]' : '[--board-max:calc(var(--room)-16.75rem)]'} wide:w-auto wide:flex-[0_1_calc(var(--room)-8.5rem)] wide:[--board-max:calc(var(--room)-8.5rem)] short:flex-[0_1_calc(var(--room)-7rem)] short:[--board-max:calc(var(--room)-7rem)]`}
      >
        <div className="board-box">
          {top}
          {board}
          {bottom}
        </div>
      </div>
      <aside className="flex min-h-0 w-full flex-col wide:w-96 wide:shrink-0 wide:overflow-x-hidden wide:overflow-y-auto short:min-w-72 short:shrink wide:rounded-2xl wide:border wide:border-line/60 wide:bg-panel wide:shadow-[inset_0_1px_0_rgb(255_255_255/0.045),0_14px_28px_-18px_rgb(0_0_0/0.5)]">
        {panel}
      </aside>
    </div>
  )
}
