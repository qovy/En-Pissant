/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
declare module 'virtual:stockfish' {
  const embedded: { js: string; wasm: string } | null
  export default embedded
}
declare module 'virtual:licences' {
  const texts: { name: string; text: string }[]
  export default texts
}
declare module 'virtual:puzzles' {
  const embedded: string | null
  export default embedded
}
