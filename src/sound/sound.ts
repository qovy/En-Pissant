import { getSettings } from '../storage/settings'

export type SoundName = 'move' | 'capture' | 'castle' | 'check' | 'promote' | 'end' | 'low-time' | 'refuse' | 'solved'

/** Every sound is generated here from scratch, so there are no audio files to download or license. */
let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null

function audio(): AudioContext | null {
  if (!ctx) {
    if (typeof AudioContext === 'undefined') return null
    ctx = new AudioContext()
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate)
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

export function playSound(name: SoundName) {
  const { sound, volume } = getSettings()
  if (!sound || volume <= 0) return
  const ac = audio()
  if (!ac || ac.state !== 'running') return
  const master = ac.createGain()
  master.gain.value = volume * volume
  master.connect(ac.destination)
  const t0 = ac.currentTime

  const envelope = (at: number, peak: number, length: number) => {
    const g = ac.createGain()
    g.gain.setValueAtTime(0.0001, t0 + at)
    g.gain.exponentialRampToValueAtTime(peak, t0 + at + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + length)
    g.connect(master)
    return g
  }
  const tone = (at: number, from: number, to: number, length: number, peak: number, type: OscillatorType = 'sine') => {
    const o = ac.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(from, t0 + at)
    o.frequency.exponentialRampToValueAtTime(to, t0 + at + length)
    o.connect(envelope(at, peak, length))
    o.start(t0 + at)
    o.stop(t0 + at + length)
  }
  /** Wood on wood: a short filtered click over a low thump. */
  const tock = (at: number, pitch = 1, peak = 0.9) => {
    const n = ac.createBufferSource()
    n.buffer = noise
    const f = ac.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 1500 * pitch
    f.Q.value = 1.2
    n.connect(f).connect(envelope(at, peak, 0.05))
    n.start(t0 + at)
    n.stop(t0 + at + 0.06)
    tone(at, 240 * pitch, 130 * pitch, 0.09, peak * 0.7)
  }
  /** A single drip. */
  const drip = (at: number, pitch = 1, peak = 0.35) => tone(at, 420 * pitch, 1250 * pitch, 0.09, peak)

  switch (name) {
    case 'move':
      return tock(0)
    case 'capture':
      tock(0, 0.8, 1)
      return drip(0.05)
    case 'castle':
      tock(0)
      return tock(0.11, 1.15)
    case 'check':
      tock(0)
      return tone(0.03, 880, 860, 0.22, 0.25, 'triangle')
    case 'promote':
      tock(0)
      return [1, 1.25, 1.5].forEach((p, i) => drip(0.06 + i * 0.08, p))
    case 'end':
      return [523, 392, 330].forEach((f, i) => tone(i * 0.15, f, f * 0.99, 0.45, 0.28, 'triangle'))
    case 'low-time':
      return [0, 0.14].forEach((at) => tone(at, 1040, 1030, 0.09, 0.25, 'triangle'))
    case 'solved':
      return [1, 1.5].forEach((p, i) => drip(0.05 + i * 0.1, p, 0.3))
    case 'refuse':
      return tone(0, 170, 110, 0.12, 0.35, 'triangle')
  }
}
