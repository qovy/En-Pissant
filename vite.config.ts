import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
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

/** Everything whose code or font files end up in the finished app, with its full licence text. */
const SHIPPED = [
  'chess.js',
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  'tailwindcss',
  'workbox-window',
  '@fontsource-variable/figtree',
  '@fontsource-variable/fredoka',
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
              maximumFileSizeToCacheInBytes: 5_000_000,
            },
            manifest: {
              name: 'En Pissant',
              short_name: 'En Pissant',
              description: 'Chess, played your way.',
              id: './',
              start_url: './',
              display: 'standalone',
              background_color: '#17130b',
              theme_color: '#17130b',
              icons: [
                { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              ],
            },
          }),
    ],
    test: { include: ['tests/**/*.test.ts'] },
  }
})
