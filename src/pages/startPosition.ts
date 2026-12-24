/** Hands a position over from the import or replay page to the new game page. */
let pending: string | null = null

export const startPosition = {
  set: (fen: string) => void (pending = fen),
  get: () => pending,
  clear: () => void (pending = null),
}
