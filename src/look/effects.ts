import type { Look } from './look'

/** Everything flies on one see-through canvas over the board, which is only busy while something is moving. */
interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  colour: string
  /** Seconds left, and in total. */
  life: number
  all: number
  gravity: number
  spin: number
  shape: 'dot' | 'square' | 'shard' | 'puff' | 'streak' | 'heart' | 'drop'
}
/** Draws one moment of an effect. `t` runs from 0 to 1. All sizes are in squares, with the board 8 wide. */
type Scene = { seconds: number; draw: (g: CanvasRenderingContext2D, t: number) => void }

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(from: T[]) => from[Math.floor(Math.random() * from.length)]
const PARTY = ['#ffc61a', '#ff5f7e', '#3fc6ff', '#7ee05a', '#b98cff', '#ffffff']
const GOLD = ['#ffc61a', '#ffe27a', '#f0a400', '#fff3c4']

const running = new WeakMap<HTMLCanvasElement, { bits: Bit[]; scenes: { scene: Scene; at: number }[] }>()

function start(canvas: HTMLCanvasElement, bits: Bit[], scene?: Scene) {
  const now = running.get(canvas)
  if (now) {
    now.bits.push(...bits)
    if (scene) now.scenes.push({ scene, at: 0 })
    return
  }
  const state = { bits, scenes: scene ? [{ scene, at: 0 }] : [] }
  running.set(canvas, state)
  const px = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1))
  canvas.width = canvas.height = px
  const g = canvas.getContext('2d')!
  let last = performance.now()
  const frame = (time: number) => {
    // After a pause, such as another tab, carry on instead of leaping ahead.
    const dt = Math.min(0.05, (time - last) / 1000)
    last = time
    g.setTransform(px / 8, 0, 0, px / 8, 0, 0)
    g.clearRect(0, 0, 8, 8)
    state.scenes = state.scenes.filter((s) => (s.at += dt) < s.scene.seconds)
    for (const { scene, at } of state.scenes) {
      g.save()
      scene.draw(g, at / scene.seconds)
      g.restore()
    }
    state.bits = state.bits.filter((b) => (b.life -= dt) > 0)
    for (const b of state.bits) {
      if (b.life > b.all) continue
      b.vy += b.gravity * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      paint(g, b)
    }
    if (canvas.isConnected && (state.bits.length || state.scenes.length)) return requestAnimationFrame(frame)
    running.delete(canvas)
    canvas.width = 0
  }
  requestAnimationFrame(frame)
}

function paint(g: CanvasRenderingContext2D, b: Bit) {
  const t = b.life / b.all
  g.save()
  g.translate(b.x, b.y)
  g.fillStyle = b.colour
  g.globalAlpha = b.shape === 'puff' ? t * 0.45 : Math.min(1, t * 2.5)
  g.beginPath()
  if (b.shape === 'puff') g.arc(0, 0, b.size * (2.1 - t), 0, 7)
  else if (b.shape === 'dot') g.arc(0, 0, b.size * (0.4 + 0.6 * t), 0, 7)
  else if (b.shape === 'streak' || b.shape === 'drop') {
    g.rotate(Math.atan2(b.vy, b.vx))
    if (b.shape === 'streak') g.rect(-b.size * 3 * t, -b.size * 0.22, b.size * 3 * t, b.size * 0.44)
    else {
      g.arc(0, 0, b.size, -1.3, 1.3)
      g.quadraticCurveTo(-b.size, b.size * 0.5, -b.size * 2.4, 0)
      g.quadraticCurveTo(-b.size, -b.size * 0.5, b.size * 0.27, -b.size * 0.96)
    }
  } else {
    g.rotate(b.spin * (b.all - b.life))
    if (b.shape === 'square') g.rect(-b.size / 2, -b.size / 2, b.size, b.size)
    else if (b.shape === 'shard') {
      g.moveTo(-b.size, -b.size * 0.5)
      g.lineTo(b.size, -b.size * 0.1)
      g.lineTo(-b.size * 0.2, b.size * 0.8)
    } else {
      g.moveTo(0, b.size)
      g.bezierCurveTo(-b.size * 1.8, -b.size * 0.3, -b.size * 0.7, -b.size * 1.4, 0, -b.size * 0.4)
      g.bezierCurveTo(b.size * 0.7, -b.size * 1.4, b.size * 1.8, -b.size * 0.3, 0, b.size)
    }
  }
  g.fill()
  g.restore()
}

function spray(count: number, x: number, y: number, from: Partial<Bit> & { shape: Bit['shape'] }, colours: string[], speed: [number, number], size: [number, number], life: [number, number]): Bit[] {
  return Array.from({ length: count }, () => {
    const a = rnd(0, Math.PI * 2)
    const v = rnd(...speed)
    const all = rnd(...life)
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: rnd(...size), colour: pick(colours), life: all, all, gravity: 0, spin: rnd(-9, 9), ...from }
  })
}

const circleWave = (x: number, y: number, reach: number, seconds: number, colour: string, width: number): Scene => ({
  seconds,
  draw(g, t) {
    g.strokeStyle = colour
    for (const late of [0, 0.22]) {
      const k = Math.max(0, (t - late) / (1 - late))
      if (!k) continue
      g.globalAlpha = (1 - k) * 0.85
      g.lineWidth = width * (1 - k * 0.7)
      g.beginPath()
      g.arc(x, y, reach * (1 - (1 - k) ** 2), 0, 7)
      g.stroke()
    }
  },
})

/** A piece is taken. `x` and `y` are the middle of the square, and `colours` belong to the taken piece. */
export function playCapture(canvas: HTMLCanvasElement, kind: Look['capture'], x: number, y: number, colours: string[]) {
  switch (kind) {
    case 'none':
      return
    case 'splash':
      return start(canvas, [...spray(16, x, y, { shape: 'drop', gravity: 9 }, GOLD, [1.4, 4], [0.05, 0.1], [0.35, 0.65])], circleWave(x, y, 0.75, 0.35, '#ffc61a', 0.09))
    case 'shatter':
      return start(canvas, spray(20, x, y, { shape: 'shard', gravity: 11 }, colours, [1, 3.8], [0.07, 0.17], [0.45, 0.8]))
    case 'smoke':
      return start(canvas, spray(13, x, y, { shape: 'puff', gravity: -0.7 }, ['#f4f1ea', '#cfcac0', '#a7a298'], [0.2, 0.95], [0.12, 0.25], [0.45, 0.85]))
    case 'sparks':
      return start(canvas, spray(24, x, y, { shape: 'streak', gravity: 5 }, ['#ffffff', '#ffe27a', '#ff9a2e'], [2.2, 5.6], [0.06, 0.12], [0.25, 0.5]))
    case 'confetti':
      return start(canvas, spray(24, x, y, { shape: 'square', gravity: 6 }, PARTY, [1.2, 4], [0.08, 0.15], [0.55, 0.95]))
    case 'pixels':
      return start(canvas, spray(22, x, y, { shape: 'square', gravity: 0, spin: 0 }, colours, [0.7, 2.8], [0.12, 0.12], [0.3, 0.6]))
    case 'ripple':
      return start(canvas, [], circleWave(x, y, 1.5, 0.6, '#ffffff', 0.12))
    case 'hearts':
      return start(canvas, spray(9, x, y, { shape: 'heart', gravity: -2.4, spin: 0 }, ['#ff4f7b', '#ff8fab', '#e02858'], [0.5, 1.7], [0.1, 0.18], [0.6, 1]))
  }
}

/** The end of a game, with the beaten king at `x`, `y`. The falling king is done by the board itself. */
export function playMate(canvas: HTMLCanvasElement, kind: Look['mate'], x: number, y: number) {
  switch (kind) {
    case 'none':
      return
    case 'topple':
      return start(canvas, spray(12, x, y + 0.35, { shape: 'puff', gravity: -0.2 }, ['#e8e2d4', '#bdb6a6'], [0.3, 1.2], [0.1, 0.2], [0.6, 1]).map((b) => ({ ...b, life: b.life + 0.45 })))
    case 'flood':
      return start(canvas, spray(18, x, y, { shape: 'drop', gravity: 9 }, GOLD, [2, 5], [0.07, 0.13], [0.5, 0.9]), {
        seconds: 2.6,
        draw(g, t) {
          // Rises, rests for a moment, and drains again.
          const level = t < 0.4 ? 1 - (1 - t / 0.4) ** 3 : t < 0.65 ? 1 : 1 - ((t - 0.65) / 0.35) ** 2
          const top = 8 - level * 8.4
          for (const [colour, a, off] of [['#f0a400', 0.5, 0], ['#ffc61a', 0.55, 2]] as const) {
            g.globalAlpha = a
            g.fillStyle = colour
            g.beginPath()
            g.moveTo(0, 8)
            for (let i = 0; i <= 16; i++) g.lineTo(i / 2, top + Math.sin(i * 0.9 + t * 16 + off) * 0.16)
            g.lineTo(8, 8)
            g.fill()
          }
          g.fillStyle = '#fff3c4'
          g.globalAlpha = 0.7
          for (let i = 0; i < 14; i++) {
            const by = 8 - ((i * 0.37 + t * 2.2) % 1) * (8 - top)
            if (by > top + 0.2) {
              g.beginPath()
              g.arc((i * 2.63) % 8, by, 0.05 + (i % 4) * 0.025, 0, 7)
              g.fill()
            }
          }
        },
      })
    case 'fireworks': {
      const bits = [0, 1, 2, 3, 4].flatMap((i) => {
        const [bx, by] = i ? [rnd(1, 7), rnd(1, 5)] : [x, y]
        const c = pick(PARTY)
        return spray(26, bx, by, { shape: 'streak', gravity: 2.4 }, [c, c, '#ffffff'], [1.6, 4.4], [0.06, 0.12], [0.6, 1.1]).map((b) => ({ ...b, life: b.life + i * 0.35 }))
      })
      return start(canvas, bits)
    }
    case 'confetti':
      return start(canvas, spray(110, 4, 0, { shape: 'square', gravity: 3 }, PARTY, [0.2, 2.2], [0.1, 0.2], [1.4, 2.4]).map((b) => ({ ...b, x: rnd(0, 8), y: rnd(-2.5, -0.2), vy: rnd(0.4, 2) })))
    case 'shockwave':
      return start(canvas, spray(20, x, y, { shape: 'streak' }, ['#ffffff', '#ffe27a'], [3, 7], [0.1, 0.18], [0.35, 0.6]), circleWave(x, y, 9, 1.1, '#fff3c4', 0.4))
    case 'lightning': {
      const bolt = Array.from({ length: 9 }, (_, i): [number, number] => [x + (i === 8 ? 0 : rnd(-0.55, 0.55)), (y * i) / 8])
      return start(canvas, spray(24, x, y, { shape: 'streak', gravity: 5 }, ['#ffffff', '#bfe6ff', '#6fc3ff'], [2, 5.5], [0.08, 0.14], [0.3, 0.6]), {
        seconds: 0.7,
        draw(g, t) {
          // One soft flash. Quick flicker can be harmful to some people.
          g.globalAlpha = (1 - t) * 0.35
          g.fillStyle = '#dff2ff'
          g.fillRect(0, 0, 8, 8)
          g.globalAlpha = 1 - t
          g.lineJoin = 'round'
          for (const [w, c] of [[0.34, '#6fc3ff'], [0.13, '#ffffff']] as const) {
            g.strokeStyle = c
            g.lineWidth = w
            g.beginPath()
            bolt.forEach(([bx, by]) => g.lineTo(bx, by))
            g.stroke()
          }
        },
      })
    }
    case 'spotlight':
      return start(canvas, [], {
        seconds: 2.2,
        draw(g, t) {
          const k = Math.min(1, t * 5, (1 - t) * 4)
          const r = 0.95 + (1 - Math.min(1, t * 4)) * 5
          const light = g.createRadialGradient(x, y, r * 0.6, x, y, r)
          light.addColorStop(0, 'rgb(0 0 0 / 0)')
          light.addColorStop(1, 'rgb(5 3 0 / 0.78)')
          g.globalAlpha = k
          g.fillStyle = light
          g.fillRect(0, 0, 8, 8)
        },
      })
  }
}
