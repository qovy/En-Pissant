import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

const SF = 'node_modules/stockfish'
const SF_JS = `${SF}/bin/stockfish-19-lite-single.js`
const SF_WASM = `${SF}/bin/stockfish-19-lite-single.wasm`

/**
 * Provides Stockfish to the app. Normally it is a separate file next to the app, loaded on demand.
 * The single-file build has nowhere to put separate files, so there it is embedded as text.
 */
function stockfish(single: boolean): Plugin {
  const id = 'virtual:stockfish'
  if (!single) {
    mkdirSync('public/engine', { recursive: true })
    copyFileSync(SF_JS, 'public/engine/stockfish.js')
    copyFileSync(SF_WASM, 'public/engine/stockfish.wasm')
    copyFileSync(`${SF}/Copying.txt`, 'public/engine/COPYING.txt')
  }
  return {
    name: 'stockfish',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load(loaded) {
      if (loaded !== `\0${id}`) return
      const embedded = single
        ? { js: readFileSync(SF_JS, 'utf8'), wasm: readFileSync(SF_WASM).toString('base64') }
        : null
      return `export default ${JSON.stringify(embedded)}`
    },
  }
}

/** Puzzles are files next to the app, fetched when needed. The single-file build has to carry them. */
function puzzleFiles(single: boolean): Plugin {
  const id = 'virtual:puzzles'
  const dir = 'public/puzzles'
  return {
    name: 'puzzles',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load(loaded) {
      if (loaded !== `\0${id}`) return
      if (!single) return 'export default null'
      const names = readdirSync(dir).filter((f) => f.endsWith('.txt'))
      const all = {
        index: JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')),
        files: Object.fromEntries(names.map((f) => [f, readFileSync(`${dir}/${f}`, 'utf8')])),
      }
      return `export default ${JSON.stringify(gzipSync(JSON.stringify(all), { level: 9 }).toString('base64'))}`
    },
  }
}

/** Everything whose code or font files end up in the finished app, with its full licence text. */
const SHIPPED = [
  'chess.js',
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  'tailwindcss',
  'workbox-window',
  '@fontsource-variable/montserrat',
  '@fontsource-variable/gabarito',
  '@fontsource-variable/onest',
  '@fontsource-variable/figtree',
  '@fontsource-variable/bricolage-grotesque',
  '@fontsource-variable/nunito',
  '@fontsource-variable/baloo-2',
  '@fontsource-variable/fraunces',
  '@fontsource-variable/lexend',
]

function licences(): Plugin {
  const id = 'virtual:licences'
  return {
    name: 'licences',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load(loaded) {
      if (loaded !== `\0${id}`) return
      const texts = SHIPPED.map((name) => {
        const file = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'].map((f) => `node_modules/${name}/${f}`).find(existsSync)
        if (!file) throw new Error(`No licence file found for ${name}`)
        return { name, text: readFileSync(file, 'utf8') }
      })
      texts.unshift({ name: 'Stockfish (GPL version 3)', text: readFileSync(`${SF}/Copying.txt`, 'utf8') })
      return `export default ${JSON.stringify(texts)}`
    },
  }
}

export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    publicDir: single ? false : 'public',
    resolve: { alias: single ? [{ find: 'virtual:pwa-register', replacement: '/src/pwa-stub.ts' }] : [] },
    build: single
      ? { outDir: 'dist-single', assetsInlineLimit: 100_000_000 }
      : { target: 'es2022' },
    plugins: [
      stockfish(single),
      puzzleFiles(single),
      licences(),
      react(),
      tailwindcss(),
      single
        ? viteSingleFile()
        : VitePWA({
            registerType: 'prompt',
            includeAssets: ['icon.svg', 'apple-touch-icon.png'],
            workbox: {
              // Includes the engine, so playing the computer works offline after the first visit.
              globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm,txt}'],
              // The app keeps these itself, once it is up and running.
              globIgnores: ['puzzles/**', 'launch/**'],
              maximumFileSizeToCacheInBytes: 5_000_000,
            },
            manifest: {
              name: 'En Pissant',
              short_name: 'En Pissant',
              description: 'Chess, played your way.',
              id: './',
              start_url: './',
              display: 'standalone',
              background_color: '#302e2b',
              theme_color: '#302e2b',
              icons: [
                { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              ],
            },
          }),
    ],
    // Some tests try hundreds of moves in a row. A slow machine can take several seconds over them.
    test: { include: ['tests/*.test.ts'], testTimeout: 45_000 },
  }
})
