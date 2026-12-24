import embedded from 'virtual:stockfish'
import type { UciPort } from './engine'

function spawn(): Worker {
  if (embedded) {
    // A page opened straight from disk may not download anything, not even from itself. So the engine
    // gets a stand-in for fetch that hands it the bytes it already came with.
    const prelude = `self.fetch = async () => new Response(
      Uint8Array.from(atob("${embedded.wasm}"), (c) => c.charCodeAt(0)),
      { headers: { "Content-Type": "application/wasm" } });\n`
    const url = URL.createObjectURL(new Blob([prelude, embedded.js], { type: 'text/javascript' }))
    return new Worker(`${url}#stockfish.wasm`)
  }
  const dir = new URL('engine/', document.baseURI)
  const wasm = new URL('stockfish.wasm', dir).href
  return new Worker(`${new URL('stockfish.js', dir).href}#${encodeURIComponent(wasm)}`)
}

/** Stockfish in a web worker, so thinking never blocks the screen. */
export const workerPort = (): UciPort => {
  const worker = spawn()
  return {
    send: (command) => worker.postMessage(command),
    listen(onLine, onError) {
      worker.onmessage = (e) => onLine(String(e.data))
      worker.onerror = () => onError()
    },
    close: () => worker.terminate(),
  }
}
