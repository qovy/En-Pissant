import { Bot, ChessPawn, CircleUserRound, ClipboardList, GraduationCap, House, Palette, Puzzle, Settings2, type LucideIcon } from 'lucide-react'
import { lazy, Suspense, useEffect, useLayoutEffect } from 'react'
import { Awards } from './career/Awards'
import { useSession } from './game/session'
import { GameScreen } from './game/GameScreen'
import { Art, type ArtName } from './ui/Art'
import { Bots } from './pages/Bots'
import { Home } from './pages/Home'
import { NewGame } from './pages/NewGame'
import { keepPuzzles } from './puzzles/offline'
import { Settings } from './pages/Settings'
import { applyUpdate, usePwa } from './pwa'
import { useRoute, type Page, toTop } from './router'
import { Button, Logo } from './ui/ui'

/** Read only when somebody opens them, so the first visit stays quick. */
const later = {
  learn: () => import('./learn/LearnPage'),
  style: () => import('./style/StylePage'),
  you: () => import('./career/YouPage'),
  report: () => import('./report/ReportPage'),
  mistakes: () => import('./report/MistakesPage'),
  analysis: () => import('./analysis/AnalysisPage'),
  puzzles: () => import('./puzzles/PuzzlesPage'),
  review: () => import('./review/ReviewPage'),
  editor: () => import('./pages/BotEditor'),
  games: () => import('./pages/Import'),
  replay: () => import('./pages/Replay'),
  credits: () => import('./pages/Credits'),
}
const LearnPage = lazy(() => later.learn().then((m) => ({ default: m.LearnPage })))
const StylePage = lazy(() => later.style().then((m) => ({ default: m.StylePage })))
const YouPage = lazy(() => later.you().then((m) => ({ default: m.YouPage })))
const ReportPage = lazy(() => later.report().then((m) => ({ default: m.ReportPage })))
const MistakesPage = lazy(() => later.mistakes().then((m) => ({ default: m.MistakesPage })))
const AnalysisPage = lazy(() => later.analysis().then((m) => ({ default: m.AnalysisPage })))
const PuzzlesPage = lazy(() => later.puzzles().then((m) => ({ default: m.PuzzlesPage })))
const ReviewPage = lazy(() => later.review().then((m) => ({ default: m.ReviewPage })))
const BotEditor = lazy(() => later.editor().then((m) => ({ default: m.BotEditor })))
const Import = lazy(() => later.games().then((m) => ({ default: m.Import })))
const Replay = lazy(() => later.replay().then((m) => ({ default: m.Replay })))
const Credits = lazy(() => later.credits().then((m) => ({ default: m.Credits })))

/** Holds the place of a page that is still on its way. It shows up late, so quick pages arrive without a flicker. */
const Loading = () => (
  <div role="status" aria-label="Loading" className="ep-late grid min-h-48 place-items-center">
    <span aria-hidden="true" className="size-8 animate-spin rounded-full border-[3px] border-line border-t-gold motion-reduce:animate-none" />
  </div>
)

/** Everything that lives under Games. */
const GAMES: Page[] = ['import', 'replay', 'review', 'report', 'mistakes', 'analysis']

const NAV: { to: Page; label: string; Icon: LucideIcon; art: ArtName; also?: Page[]; phone?: boolean }[] = [
  { to: 'home', label: 'Home', Icon: House, art: 'home', phone: true },
  { to: 'play', label: 'Play', Icon: ChessPawn, art: 'play', phone: true },
  { to: 'bots', label: 'Bots', Icon: Bot, art: 'bots', also: ['bot-editor'] },
  { to: 'puzzles', label: 'Puzzles', Icon: Puzzle, art: 'puzzle', phone: true },
  { to: 'learn', label: 'Learn', Icon: GraduationCap, art: 'learn', phone: true },
  { to: 'import', label: 'Games', Icon: ClipboardList, art: 'games', also: GAMES, phone: true },
  { to: 'you', label: 'You', Icon: CircleUserRound, art: 'you' },
  { to: 'style', label: 'Style', Icon: Palette, art: 'style' },
  { to: 'settings', label: 'Settings', Icon: Settings2, art: 'settings', also: ['credits'] },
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
      {NAV.map(({ to, label, Icon, art, also, phone }) => (
        <a
          key={to}
          href={`#/${to}`}
          aria-label={label}
          aria-current={route === to || also?.includes(route) ? 'page' : undefined}
          className={`group relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[12px] leading-none font-semibold text-muted transition-colors hover:text-ink aria-[current]:text-ink wide:flex-none wide:rounded-xl wide:hover:bg-raised wide:aria-[current]:bg-raised full:min-h-12 full:flex-row full:justify-start full:gap-3 full:px-2.5 full:text-[16px] full:font-semibold short:min-h-11 short:flex-col short:justify-center short:gap-0 short:px-0 ${phone ? '' : 'max-wide:hidden'} ${to === 'style' ? 'wide:mt-auto' : ''}`}
        >
          <Art name={art} plain className="size-6 text-muted group-hover:text-ink group-aria-[current]:text-gold max-wide:hidden" />
          <Icon strokeWidth={2} fill="currentColor" className="size-6.5 wide:hidden [fill-opacity:0] group-aria-[current]:text-gold group-aria-[current]:[fill-opacity:0.28] " aria-hidden="true" />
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
    // Fetched ahead, so that no page has to load when it is opened.
    const u = setTimeout(() => Object.values(later).forEach((get) => void get().catch(() => {})), 2500)
    return () => (clearTimeout(t), clearTimeout(u))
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
        {route === 'bot-editor' && (
          <Suspense fallback={<Loading />}>
            <BotEditor id={detail} />
          </Suspense>
        )}
        {route === 'puzzles' && (
          <Suspense fallback={<Loading />}>
            <PuzzlesPage key={detail} mode={detail} />
          </Suspense>
        )}
        {route === 'learn' && (
          <Suspense fallback={<Loading />}>
            <LearnPage key={detail} what={detail} />
          </Suspense>
        )}
        {route === 'import' && (
          <Suspense fallback={<Loading />}>
            <Import />
          </Suspense>
        )}
        {route === 'replay' && (
          <Suspense fallback={<Loading />}>
            <Replay />
          </Suspense>
        )}
        {route === 'review' && (
          <Suspense fallback={<Loading />}>
            <ReviewPage />
          </Suspense>
        )}
        {(route === 'report' || route === 'mistakes' || route === 'analysis') && (
          <Suspense fallback={<Loading />}>{route === 'report' ? <ReportPage /> : route === 'mistakes' ? <MistakesPage /> : <AnalysisPage />}</Suspense>
        )}
        {route === 'style' && (
          <Suspense fallback={<Loading />}>
            <StylePage tab={detail} />
          </Suspense>
        )}
        {route === 'you' && (
          <Suspense fallback={<Loading />}>
            <YouPage key={detail} edit={detail === 'edit'} />
          </Suspense>
        )}
        {route === 'settings' && <Settings />}
        {route === 'credits' && (
          <Suspense fallback={<Loading />}>
            <Credits />
          </Suspense>
        )}
      </div>
      </div>
    </div>
  )
}
