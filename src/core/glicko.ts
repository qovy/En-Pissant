/** Glicko-2, as published by Mark Glickman (glicko.net/glicko/glicko2.pdf). */
export interface Rating {
  rating: number
  /** Rating deviation: how unsure we are. */
  rd: number
  /** Volatility: how much results swing. */
  vol: number
}

export const NEW_RATING: Rating = { rating: 1000, rd: 350, vol: 0.06 }

const SCALE = 173.7178
const TAU = 0.5
const g = (phi: number) => 1 / Math.sqrt(1 + (3 * phi * phi) / Math.PI ** 2)
const expect = (mu: number, muJ: number, phiJ: number) => 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)))

/** New rating after a set of results. Scores are 1, 0.5 or 0. */
export function rate(me: Rating, results: { rating: number; rd: number; score: number }[], base = 1500): Rating {
  const mu = (me.rating - base) / SCALE
  const phi = me.rd / SCALE
  if (!results.length) return { ...me, rd: Math.min(350, SCALE * Math.hypot(phi, me.vol)) }
  const games = results.map((r) => {
    const phiJ = r.rd / SCALE
    const muJ = (r.rating - base) / SCALE
    return { g: g(phiJ), e: expect(mu, muJ, phiJ), score: r.score }
  })
  const v = 1 / games.reduce((s, x) => s + x.g ** 2 * x.e * (1 - x.e), 0)
  const sum = games.reduce((s, x) => s + x.g * (x.score - x.e), 0)
  const delta = v * sum

  const a = Math.log(me.vol ** 2)
  const f = (x: number) => {
    const ex = Math.exp(x)
    return (ex * (delta ** 2 - phi ** 2 - v - ex)) / (2 * (phi ** 2 + v + ex) ** 2) - (x - a) / TAU ** 2
  }
  let A = a
  let B: number
  if (delta ** 2 > phi ** 2 + v) B = Math.log(delta ** 2 - phi ** 2 - v)
  else {
    let k = 1
    while (f(a - k * TAU) < 0) k++
    B = a - k * TAU
  }
  let fA = f(A)
  let fB = f(B)
  while (Math.abs(B - A) > 1e-6) {
    const C = A + ((A - B) * fA) / (fB - fA)
    const fC = f(C)
    if (fC * fB <= 0) [A, fA] = [B, fB]
    else fA /= 2
    ;[B, fB] = [C, fC]
  }
  const vol = Math.exp(A / 2)
  const phi2 = 1 / Math.sqrt(1 / (phi ** 2 + vol ** 2) + 1 / v)
  return { rating: base + SCALE * (mu + phi2 ** 2 * sum), rd: SCALE * phi2, vol }
}
