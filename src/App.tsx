import { lazy, Suspense, useEffect, useLayoutEffect } from 'react'
import { Awards } from './career/Awards'
import { useSession } from './game/session'
import { GameScreen } from './game/GameScreen'
import { BotEditor } from './pages/BotEditor'
import { Bots } from './pages/Bots'
import { Credits } from './pages/Credits'
import { Home } from './pages/Home'
import { Import } from './pages/Import'
import { NewGame } from './pages/NewGame'
import { Replay } from './pages/Replay'
import { ReviewPage } from './review/ReviewPage'
import { keepPuzzles } from './puzzles/offline'
import { PuzzlesPage } from './puzzles/PuzzlesPage'
import { Settings } from './pages/Settings'
import { applyUpdate, usePwa } from './pwa'
import { useRoute, type Page, toTop } from './router'
import { Art, type ArtName } from './ui/Art'
import { Button, Logo } from './ui/ui'

/** Read only when somebody opens them, so the first visit stays quick. */
const LearnPage = lazy(() => import('./learn/LearnPage').then((m) => ({ default: m.LearnPage })))

const StylePage = lazy(() => import('./style/StylePage').then((m) => ({ default: m.StylePage })))

const YouPage = lazy(() => import('./career/YouPage').then((m) => ({ default: m.YouPage })))
const ReportPage = lazy(() => import('./report/ReportPage').then((m) => ({ default: m.ReportPage })))
const MistakesPage = lazy(() => import('./report/MistakesPage').then((m) => ({ default: m.MistakesPage })))
const AnalysisPage = lazy(() => import('./analysis/AnalysisPage').then((m) => ({ default: m.AnalysisPage })))

/** Everything that lives under Games. */
const GAMES: Page[] = ['import', 'replay', 'review', 'report', 'mistakes', 'analysis']

const NAV: { to: Page; label: string; art: ArtName; also?: Page[]; phone?: boolean }[] = [
  { to: 'home', label: 'Home', art: 'home', phone: true },
  { to: 'play', label: 'Play', art: 'play', phone: true },
  { to: 'bots', label: 'Bots', art: 'bots', also: ['bot-editor'] },
  { to: 'puzzles', label: 'Puzzles', art: 'puzzle', phone: true },
  { to: 'learn', label: 'Learn', art: 'learn', phone: true },
  { to: 'import', label: 'Games', art: 'games', also: GAMES, phone: true },
  { to: 'you', label: 'You', art: 'you' },
  { to: 'style', label: 'Style', art: 'style' },
  { to: 'settings', label: 'Settings', art: 'settings', also: ['credits'] },
]

/** A column at the side where there is room, only icons where there is little, and tabs under a thumb on phones. */
function Nav({ route }: { route: Page }) {
  return (
    <nav
      aria-label="Main"
      className="ep-nav z-30 flex shrink-0 border-line/60 max-wide:order-last max-wide:group-has-[[data-focus]]/app:hidden max-wide:border-t max-wide:pb-[max(0px,calc(env(safe-area-inset-bottom)-0.75rem))] wide:w-20 wide:flex-col wide:gap-1 wide:border-r wide:p-2.5 full:w-56 full:p-3 short:w-14 short:gap-0 short:overflow-y-auto short:p-1"
    >
      <a href="#/home" aria-label="En Pissant, home" className="mb-3 flex items-center gap-2.5 rounded-xl p-2 max-wide:hidden wide:justify-center full:justify-start short:hidden">
        <Logo size={32} />
        <span className="hidden font-display text-[22px] leading-none text-ink full:inline">En Pissant</span>
      </a>
      {NAV.map(({ to, label, art, also, phone }) => (
        <a
          key={to}
          href={`#/${to}`}
          aria-label={label}
          aria-current={route === to || also?.includes(route) ? 'page' : undefined}
          className={`group relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[12px] leading-none font-semibold text-muted transition-colors hover:text-ink aria-[current]:text-ink wide:flex-none wide:rounded-xl wide:hover:bg-raised wide:aria-[current]:bg-raised full:min-h-11 full:flex-row full:justify-start full:gap-3 full:px-3 full:text-[16px] short:min-h-11 short:flex-col short:justify-center short:gap-0 short:px-0 ${phone ? '' : 'max-wide:hidden'} ${to === 'style' ? 'wide:mt-auto' : ''}`}
        >
          <Art name={art} className="size-7 transition-[filter,opacity] max-wide:group-not-aria-[current]:opacity-60 max-wide:group-not-aria-[current]:grayscale full:size-6.5 short:size-6" />
          <span className="short:hidden">{label}</span>
        </a>
      ))}
    </nav>
  )
}

export function App() {
  const { page: route, detail } = useRoute()
  const { game } = useSession()
  const { updateReady } = usePwa()
  useEffect(() => {
    // After the app itself has settled, so the first visit stays quick.
    const t = setTimeout(() => void keepPuzzles(), 4000)
    return () => clearTimeout(t)
  }, [])
  // Every screen starts at its top. The tabs of the style page keep their place.
  const screen = route === 'style' ? route : `${route}/${detail}/${game?.state.config.id}`
  useLayoutEffect(toTop, [screen])
  return (
    <div className="group/app flex h-full flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] wide:flex-row">
      {/* Solid, so that nothing shows or blurs behind the clock of the phone. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[env(safe-area-inset-top)] bg-ground" />
      <Nav route={route} />
      <Awards hold={route === 'play' && !!game && !game.state.result} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      {updateReady && (
        <div role="status" className="m-3 mb-1 flex items-center justify-between gap-3 rounded-xl bg-raised px-3 py-1.5 text-sm">
          A new version is ready. Your game will be kept.
          <Button look="gold" onClick={() => void applyUpdate(true)}>
            Update
          </Button>
        </div>
      )}
      <div id="page" key={route} className="ep-screen min-h-0 flex-1 overflow-y-auto wide:pb-[env(safe-area-inset-bottom)]">
        {route === 'home' && <Home />}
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
        {(route === 'report' || route === 'mistakes' || route === 'analysis') && (
          <Suspense fallback={null}>{route === 'report' ? <ReportPage /> : route === 'mistakes' ? <MistakesPage /> : <AnalysisPage />}</Suspense>
        )}
        {route === 'style' && (
          <Suspense fallback={null}>
            <StylePage tab={detail} />
          </Suspense>
        )}
        {route === 'you' && (
          <Suspense fallback={null}>
            <YouPage key={detail} edit={detail === 'edit'} />
          </Suspense>
        )}
        {route === 'settings' && <Settings />}
        {route === 'credits' && <Credits />}
      </div>
      </div>
    </div>
  )
}
