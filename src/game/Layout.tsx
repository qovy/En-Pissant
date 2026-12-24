import type { ReactNode } from 'react'

/** Phones: everything stacked, board edge to edge. Wide screens: board on the left, panel on the right. */
export function Layout(props: { board: ReactNode; top?: ReactNode; bottom?: ReactNode; panel: ReactNode }) {
  const { board, top, bottom, panel } = props
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col wide:h-full wide:flex-row wide:justify-center wide:gap-6 wide:px-6 wide:pb-4 short:gap-3 short:px-3 short:pb-0">
      <div className="w-full [--board-max:calc(100dvh-16.75rem)] wide:w-auto wide:flex-[0_1_calc(100dvh-10.5rem)] wide:[--board-max:calc(100dvh-10.5rem)] short:flex-[0_1_calc(100dvh-7rem)] short:[--board-max:calc(100dvh-7rem)]">
        <div className="board-box">
          {top}
          {board}
          {bottom}
        </div>
      </div>
      <aside className="flex min-h-0 w-full flex-col wide:my-1 wide:w-96 wide:shrink-0 wide:overflow-x-hidden wide:overflow-y-auto short:min-w-72 short:shrink wide:rounded-2xl wide:bg-panel">
        {panel}
      </aside>
    </div>
  )
}
