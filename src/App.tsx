import { Paintbrush, Settings as Gear } from 'lucide-react'
import { lazy, Suspense, useEffect } from 'react'
import { useSession } from './game/session'
import { GameScreen } from './game/GameScreen'
import { BotEditor } from './pages/BotEditor'
import { Bots } from './pages/Bots'
import { Credits } from './pages/Credits'
import { Import } from './pages/Import'
import { NewGame } from './pages/NewGame'
import { Replay } from './pages/Replay'
import { ReviewPage } from './review/ReviewPage'
import { keepPuzzles } from './puzzles/offline'
import { PuzzlesPage } from './puzzles/PuzzlesPage'
import { Settings } from './pages/Settings'
import { applyUpdate, usePwa } from './pwa'
import { useRoute, type Page } from './router'
import { Button, Logo } from './ui/ui'

/** Read only when somebody opens them, so the first visit stays quick. */
const LearnPage = lazy(() => import('./learn/LearnPage').then((m) => ({ default: m.LearnPage })))

const StylePage = lazy(() => import('./style/StylePage').then((m) => ({ default: m.StylePage })))

const NAV: { to: Page; label: string }[] = [
  { to: 'play', label: 'Play' },
  { to: 'bots', label: 'Bots' },
  { to: 'puzzles', label: 'Puzzles' },
  { to: 'learn', label: 'Learn' },
  { to: 'import', label: 'Games' },
  { to: 'style', label: 'Style' },
  { to: 'settings', label: 'Settings' },
]

export function App() {
  const { page: route, detail } = useRoute()
  const { game } = useSession()
  const { updateReady } = usePwa()
  useEffect(() => {
    // After the app itself has settled, so the first visit stays quick.
    const t = setTimeout(() => void keepPuzzles(), 4000)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="flex h-full flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <header
        // Sideways phones have no height to spare during a game.
        className={`flex h-13 shrink-0 items-center gap-2 px-3 max-[430px]:px-1 wide:h-14 wide:px-6 ${route === 'play' && game ? 'short:hidden' : ''}`}
      >
        <a href="#/play" className="flex items-center gap-2 rounded-lg max-[430px]:hidden" aria-label="En Pissant, home">
          <Logo />
          <span className="hidden font-display text-2xl font-semibold text-gold min-[560px]:inline">En Pissant</span>
        </a>
        <nav aria-label="Main" className="ml-auto flex max-[430px]:mx-auto">
          {NAV.map(({ to, label }) => (
            <a
              key={to}
              href={`#/${to}`}
              aria-current={route === to || (to === 'bots' && route === 'bot-editor') || (to === 'import' && (route === 'replay' || route === 'review')) ? 'page' : undefined}
              className="flex min-h-11 min-w-10 items-center justify-center rounded-lg px-1.5 text-[16px] font-medium text-muted max-[355px]:min-w-9 max-[355px]:px-1 max-[355px]:text-[14px] min-[400px]:px-2 min-[560px]:px-2.5 hover:text-ink aria-[current]:text-gold"
            >
              {to === 'settings' ? <Gear size={22} aria-label={label} /> : to === 'style' ? <Paintbrush size={22} aria-label={label} /> : label}
            </a>
          ))}
        </nav>
      </header>
      {updateReady && (
        <div role="status" className="mx-3 mb-2 flex items-center justify-between gap-3 rounded-xl bg-raised px-3 py-1.5 text-sm">
          A new version is ready. Your game will be kept.
          <Button look="gold" onClick={() => void applyUpdate(true)}>
            Update
          </Button>
        </div>
      )}
      <div key={route} className="min-h-0 flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">
        {route === 'play' && (game ? <GameScreen key={game.state.config.id} game={game} /> : <NewGame />)}
        {route === 'bots' && <Bots />}
        {route === 'bot-editor' && <BotEditor id={detail} />}
        {route === 'puzzles' && <PuzzlesPage key={detail} mode={detail} />}
        {route === 'learn' && (
          <Suspense fallback={null}>
            <LearnPage key={detail} what={detail} />
          </Suspense>
        )}
        {route === 'import' && <Import />}
        {route === 'replay' && <Replay />}
        {route === 'review' && <ReviewPage />}
        {route === 'style' && (
          <Suspense fallback={null}>
            <StylePage tab={detail} />
          </Suspense>
        )}
        {route === 'settings' && <Settings />}
        {route === 'credits' && <Credits />}
      </div>
    </div>
  )
}
