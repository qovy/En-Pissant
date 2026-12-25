import { getLook, type Look } from '../look/look'
import { getSettings } from '../storage/settings'

export type SoundName = 'move' | 'capture' | 'castle' | 'check' | 'promote' | 'end' | 'low-time' | 'refuse' | 'solved'

/** Every sound is generated here from scratch, so there are no audio files to download or license. */
let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null

function audio(): AudioContext | null {
  if (!ctx) {
    if (typeof AudioContext === 'undefined') return null
    ctx = new AudioContext()
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return ctx
}

/** Browsers only allow sound after a tap or key press, so wake the audio on the first one. */
export function unlockAudio() {
  const wake = () => void audio()?.resume()
  addEventListener('pointerdown', wake, { once: true })
  addEventListener('keydown', wake, { once: true })
}

interface Kit {
  /** A note that may slide. Times are in seconds. */
  tone: (at: number, from: number, to: number, length: number, peak: number, type?: OscillatorType) => void
  /** A burst of noise around one pitch, which may slide too. */
  hiss: (at: number, pitch: number, length: number, peak: number, q?: number, to?: number) => void
}

function kit(ac: AudioContext, volume: number): Kit {
  const master = ac.createGain()
  master.gain.value = volume * volume
  master.connect(ac.destination)
  const t0 = ac.currentTime
  const envelope = (at: number, peak: number, length: number) => {
    const g = ac.createGain()
    g.gain.setValueAtTime(0.0001, t0 + at)
    g.gain.exponentialRampToValueAtTime(peak, t0 + at + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + length)
    g.connect(master)
    return g
  }
  return {
    tone(at, from, to, length, peak, type = 'sine') {
      const o = ac.createOscillator()
      o.type = type
      o.frequency.setValueAtTime(from, t0 + at)
      o.frequency.exponentialRampToValueAtTime(to, t0 + at + length)
      o.connect(envelope(at, peak, length))
      o.start(t0 + at)
      o.stop(t0 + at + length)
    },
    hiss(at, pitch, length, peak, q = 1.2, to = pitch) {
      const n = ac.createBufferSource()
      n.buffer = noise
      const f = ac.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.setValueAtTime(pitch, t0 + at)
      f.frequency.exponentialRampToValueAtTime(to, t0 + at + length)
      f.Q.value = q
      n.connect(f).connect(envelope(at, peak, length))
      n.start(t0 + at)
      n.stop(t0 + at + length + 0.01)
    },
  }
}

interface Pack {
  /** One piece put down. */
  put: (k: Kit, at: number, pitch: number, peak: number) => void
  /** What a capture adds. */
  take: (k: Kit, at: number) => void
  /** A short bright note, used for check, promotion, a solved puzzle and the end. */
  ring: (k: Kit, at: number, pitch: number, peak: number) => void
  end?: (k: Kit) => void
}

/** Wood on wood: a tiny click, the ring of the wood, and a low thump under it. */
const tock: Pack['put'] = (k, at, pitch, peak) => (
  k.hiss(at, 2300 * pitch, 0.018, peak * 0.8, 0.8),
  k.tone(at, 1180 * pitch, 1120 * pitch, 0.032, peak * 0.22),
  k.tone(at, 540 * pitch, 500 * pitch, 0.06, peak * 0.5),
  k.tone(at, 215 * pitch, 160 * pitch, 0.085, peak * 0.6)
)
const drip = (k: Kit, at: number, pitch = 1, peak = 0.35) => k.tone(at, 420 * pitch, 1250 * pitch, 0.09, peak)

const PACKS: Record<Look['sounds'], Pack> = {
  drip: { put: tock, take: (k, at) => drip(k, at + 0.05), ring: (k, at, p, v) => drip(k, at, p * 1.1, v) },
  wood: { put: tock, take: (k, at) => tock(k, at + 0.06, 1.35, 0.7), ring: (k, at, p, v) => (k.tone(at, 620 * p, 600 * p, 0.14, v, 'triangle'), k.hiss(at, 1900, 0.03, v)) },
  stone: {
    put: (k, at, p, v) => (k.hiss(at, 3200 * p, 0.035, v * 1.1, 3), k.hiss(at, 700 * p, 0.09, v * 0.8, 2), k.tone(at, 170 * p, 95 * p, 0.1, v * 0.6)),
    take: (k, at) => k.hiss(at + 0.05, 1900, 0.16, 0.6, 1.5, 600),
    ring: (k, at, p, v) => (k.tone(at, 1180 * p, 1170 * p, 0.35, v * 0.6), k.hiss(at, 3600, 0.03, v)),
  },
  glass: {
    put: (k, at, p, v) => (k.tone(at, 2100 * p, 2080 * p, 0.16, v * 0.32), k.tone(at, 3370 * p, 3350 * p, 0.09, v * 0.16), k.hiss(at, 5200, 0.02, v * 0.5, 2)),
    take: (k, at) => [0, 0.03, 0.07, 0.1].forEach((d, i) => k.tone(at + 0.04 + d, 2600 + i * 730, 2550 + i * 730, 0.13, 0.13)),
    ring: (k, at, p, v) => (k.tone(at, 1560 * p, 1555 * p, 0.5, v * 0.6), k.tone(at, 3130 * p, 3120 * p, 0.25, v * 0.2)),
  },
  soft: {
    put: (k, at, p, v) => (k.tone(at, 210 * p, 150 * p, 0.11, v * 0.55), k.hiss(at, 500 * p, 0.05, v * 0.35, 0.8)),
    take: (k, at) => k.tone(at + 0.05, 300, 190, 0.14, 0.4),
    ring: (k, at, p, v) => k.tone(at, 520 * p, 518 * p, 0.35, v * 0.8),
  },
  arcade: {
    put: (k, at, p, v) => k.tone(at, 330 * p, 440 * p, 0.06, v * 0.16, 'square'),
    take: (k, at) => (k.tone(at + 0.02, 520, 90, 0.18, 0.17, 'square'), k.hiss(at + 0.02, 2400, 0.12, 0.3, 0.5, 500)),
    ring: (k, at, p, v) => k.tone(at, 660 * p, 662 * p, 0.09, v * 0.45, 'square'),
    end: (k) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => k.tone(i * 0.09, f, f, 0.1, 0.13, 'square')),
  },
  space: {
    put: (k, at, p, v) => k.tone(at, 900 * p, 240 * p, 0.12, v * 0.35, 'triangle'),
    take: (k, at) => k.tone(at + 0.02, 1700, 120, 0.24, 0.2, 'sawtooth'),
    ring: (k, at, p, v) => (k.tone(at, 700 * p, 1050 * p, 0.2, v * 0.7), k.tone(at + 0.03, 1050 * p, 700 * p, 0.25, v * 0.3)),
    end: (k) => (k.tone(0, 200, 900, 0.7, 0.2, 'triangle'), k.tone(0.1, 300, 1350, 0.7, 0.12), k.tone(0.75, 1350, 1340, 0.6, 0.2)),
  },
  drums: {
    put: (k, at, p, v) => (k.tone(at, 160 * p, 58 * p, 0.16, v), k.hiss(at, 1000, 0.02, v * 0.4)),
    take: (k, at) => (k.hiss(at + 0.09, 1900, 0.13, 0.9, 0.6), k.tone(at + 0.09, 210, 150, 0.09, 0.5)),
    ring: (k, at, p, v) => k.hiss(at, 7200 * p ** 0.3, 0.16, v * 1.3, 1.6),
    end: (k) => ([0, 0.12, 0.24].forEach((at) => (k.hiss(at, 1900, 0.1, 0.8, 0.6), k.tone(at, 210, 150, 0.08, 0.4))), k.tone(0.4, 150, 45, 0.35, 1), k.hiss(0.4, 6500, 0.9, 0.5, 0.7)),
  },
  keys: {
    put: (k, at, p, v) => (k.hiss(at, 2700 * p, 0.018, v, 1.8), k.hiss(at + 0.035, 1700 * p, 0.022, v * 0.55, 1.8)),
    take: (k, at) => [0.06, 0.1].forEach((d) => k.hiss(at + d, 2900, 0.018, 0.8, 1.8)),
    ring: (k, at, p, v) => (k.tone(at, 2350 * p, 2345 * p, 0.4, v * 0.6), k.tone(at, 4710 * p, 4700 * p, 0.2, v * 0.15)),
    end: (k) => (k.tone(0, 2350, 2345, 0.5, 0.25), k.hiss(0.2, 900, 0.35, 0.5, 2, 2600), k.hiss(0.56, 1300, 0.05, 1)),
  },
  throne: {
    put: (k, at, p, v) => (drip(k, at, 0.75 * p, v * 0.42), k.tone(at + 0.07, 900 * p, 480 * p, 0.05, v * 0.12)),
    take: (k, at) => (k.tone(at + 0.05, 320, 85, 0.2, 0.6), [0.12, 0.17, 0.23].forEach((d, i) => drip(k, at + d, 1.2 + i * 0.35, 0.2))),
    ring: (k, at, p, v) => drip(k, at, p * 1.7, v),
    // The chain is pulled.
    end: (k) => (k.hiss(0, 500, 0.35, 0.5, 0.7, 1500), k.hiss(0.25, 1500, 1.3, 0.75, 0.6, 260), [1.35, 1.5, 1.72].forEach((at, i) => k.tone(at, 190 - i * 25, 95, 0.13, 0.4))),
  },
}

export function playSound(name: SoundName, pack: Look['sounds'] = getLook().sounds) {
  const { sound, volume } = getSettings()
  if (!sound || volume <= 0) return
  const ac = audio()
  if (!ac || ac.state !== 'running') return
  const k = kit(ac, volume)
  const { put, take, ring, end } = PACKS[pack]
  switch (name) {
    case 'move':
      return put(k, 0, 1, 0.9)
    case 'capture':
      return put(k, 0, 0.8, 1), take(k, 0)
    case 'castle':
      return put(k, 0, 1, 0.9), put(k, 0.11, 1.15, 0.9)
    case 'check':
      return put(k, 0, 1, 0.9), k.tone(0.03, 880, 860, 0.22, 0.25, 'triangle')
    case 'promote':
      return put(k, 0, 1, 0.9), [1, 1.25, 1.5].forEach((p, i) => ring(k, 0.06 + i * 0.08, p, 0.35))
    case 'end':
      return end ? end(k) : [523, 392, 330].forEach((f, i) => k.tone(i * 0.15, f, f * 0.99, 0.45, 0.28, 'triangle'))
    case 'solved':
      return [1, 1.5].forEach((p, i) => ring(k, 0.05 + i * 0.1, p, 0.3))
    // A warning and a refusal must be recognised at once, so they are the same everywhere.
    case 'low-time':
      return [0, 0.14].forEach((at) => k.tone(at, 1040, 1030, 0.09, 0.25, 'triangle'))
    case 'refuse':
      return k.tone(0, 170, 110, 0.12, 0.35, 'triangle')
  }
}
