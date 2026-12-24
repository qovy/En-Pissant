// The single-file version runs straight from disk, where browsers do not allow service workers.
export const registerSW = (_options?: unknown) => async () => {}
