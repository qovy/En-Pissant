import { ArrowRight } from 'lucide-react'
import { playSound } from '../sound/sound'
import { setSetting, useSettings, type Settings as S } from '../storage/settings'
import { install, isInstalled, usePwa } from '../pwa'
import { go } from '../router'
import { Art } from '../ui/Art'
import { useWide } from '../ui/useWide'
import { Button, Page, Toggle } from '../ui/ui'
import { BackupCard } from './Backup'

type Flag = { [K in keyof S]: S[K] extends boolean ? K : never }[keyof S]

/** Only the keys that really work. A key is shown in a small box, the way it looks on a keyboard. */
const Key = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-grid min-w-7 place-items-center rounded-md border border-line bg-ground px-1.5 py-0.5 font-sans text-sm font-semibold text-ink">
    {children}
  </kbd>
)

function Keys() {
  return (
    <dl className="space-y-3 py-3 text-sm">
      <div>
        <dt className="flex flex-wrap items-center gap-1.5 font-medium">
          <Key>Tab</Key> to the board, then <Key>←</Key> <Key>↑</Key> <Key>↓</Key> <Key>→</Key> and <Key>Enter</Key>
        </dt>
        <dd className="mt-0.5 text-muted">Pick up a piece and put it down. Escape puts it back. A screen reader reads out each square.</dd>
      </div>
      <div>
        <dt className="flex flex-wrap items-center gap-1.5 font-medium">
          <Key>←</Key> <Key>→</Key> step through the moves, <Key>↑</Key> <Key>↓</Key> jump to the start or the latest move
        </dt>
        <dd className="mt-0.5 text-muted">Works in a game, a review and the analysis board.</dd>
      </div>
      <div>
        <dt className="flex flex-wrap items-center gap-1.5 font-medium">
          <Key>F</Key> turns the board round
        </dt>
        <dd className="mt-0.5 text-muted">In a game.</dd>
      </div>
      <div>
        <dt className="flex flex-wrap items-center gap-1.5 font-medium">
          <Key>U</Key> takes back your last move
        </dt>
        <dd className="mt-0.5 text-muted">Against a bot. The same as the Undo button.</dd>
      </div>
    </dl>
  )
}

export function Settings() {
  const s = useSettings()
  const pwa = usePwa()
  const wide = useWide()
  const toggle = (key: Flag, label: string, hint?: string) => (
    <Toggle label={label} hint={hint} checked={s[key]} onChange={(v) => setSetting(key, v)} />
  )
  const onDisk = location.protocol === 'file:'
  return (
    <Page title="Settings" size="s" up={{ label: 'Back to Home', to: () => go('home'), phone: true }}>
      <a href="#/style" className="mb-6 flex min-h-17 items-center gap-3.5 rounded-2xl bg-panel px-4 py-3 hover:bg-raised">
        <Art name="style" className="size-10" />
        <span className="flex-1">
          <span className="block leading-tight font-semibold">Make it yours</span>
          <span className="text-sm text-muted">Pieces, boards, colours, effects, sounds and layout</span>
        </span>
        <ArrowRight size={19} className="shrink-0 text-muted" />
      </a>

      <Group title="Playing">
        {toggle('showLegal', 'Show legal moves', 'Dots on the squares a piece can go to')}
        {toggle('autoQueen', 'Always promote to a queen', 'Skips the piece picker')}
        {toggle('autoFlip', 'Turn the board each move', 'For two players on one device')}
        {toggle('confirmResign', 'Ask before resigning')}
        {toggle('botChat', 'Bots can talk')}
      </Group>

      <Group title="Easier to see">
        {toggle('coordinates', 'Show coordinates', 'Letters and numbers on the edge squares')}
        {toggle('safeColours', 'Colourblind-safe board', 'Blue and orange highlights on a neutral board')}
        {toggle('reduceMotion', 'Reduce motion', 'Pieces jump instead of slide')}
      </Group>

      <Group title="Sound">
        {toggle('sound', 'Sound effects')}
        <label className="flex min-h-14 items-center gap-4 py-2">
          <span className="font-medium">Volume</span>
          <input
            type="range"
            min={0}
            max={100}
            disabled={!s.sound}
            value={Math.round(s.volume * 100)}
            onChange={(e) => setSetting('volume', Number(e.target.value) / 100)}
            onPointerUp={() => playSound('move')}
            onKeyUp={() => playSound('move')}
            className="h-11 flex-1 accent-gold"
          />
        </label>
      </Group>

      {wide && (
        <Group title="Keys">
          <Keys />
        </Group>
      )}

      <Group title="Your data">
        <BackupCard />
      </Group>

      <Group title="Install">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {isInstalled() ? (
            <p>En Pissant is installed on this device.</p>
          ) : pwa.install ? (
            <>
              <p>Add En Pissant to your device and play offline.</p>
              <Button look="gold" onClick={() => void install()}>
                Install
              </Button>
            </>
          ) : onDisk ? (
            <p className="text-muted">Installing works once the app is on a website. This is the single-file version.</p>
          ) : (
            <p className="text-muted">
              On iPhone or iPad, open the Share menu in Safari and choose Add to Home Screen. In other browsers, look for Install
              app in the browser menu.
            </p>
          )}
        </div>
      </Group>
      <p className="text-center">
        <a href="#/credits" className="inline-flex min-h-11 items-center font-semibold text-gold underline underline-offset-2">
          Credits and licences
        </a>
      </p>
    </Page>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="mb-2 ml-1 text-sm font-semibold text-muted">{title}</h2>
      <div className="divide-y divide-line/60 rounded-2xl bg-panel px-4">{children}</div>
    </section>
  )
}
