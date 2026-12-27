import { useEffect, useState } from 'react'
import { avatarSvg, studio, type AvatarSpec } from './portrait'

const cache = new Map<string, string>()
const keyOf = (spec: AvatarSpec, close: boolean) => `${close}${Object.values(spec).join()}`

function draw(spec: AvatarSpec, close: boolean): string {
  const key = keyOf(spec, close)
  let u = cache.get(key)
  if (!u) {
    u = `data:image/svg+xml,${encodeURIComponent(avatarSvg(spec, close))}`
    // Trying things out in the bot creator makes hundreds of faces.
    if (cache.size > 400) cache.delete(cache.keys().next().value!)
    cache.set(key, u)
  }
  return u
}

/* A page full of portraits is drawn a few at a time, so that it opens at once also on slow phones. */
const waiting = new Set<() => void>()
let running = false
function next() {
  const end = performance.now() + 6
  for (const job of waiting) {
    waiting.delete(job)
    job()
    if (performance.now() > end) break
  }
  running = waiting.size > 0
  if (running) requestAnimationFrame(next)
}
function later(job: () => void) {
  waiting.add(job)
  if (!running) {
    running = true
    requestAnimationFrame(next)
  }
  return () => void waiting.delete(job)
}

const NOTHING = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'/%3E"

/** `close` is for small places: it shows little more than the face. */
export const Avatar = ({ spec, close = false, className = '' }: { spec: AvatarSpec; close?: boolean; className?: string }) => {
  const key = keyOf(spec, close)
  const [, drawn] = useState('')
  const ready = cache.get(key)
  useEffect(() => {
    if (cache.has(key)) return
    return later(() => (draw(spec, close), drawn(key)))
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return <img src={ready ?? NOTHING} alt="" draggable={false} decoding="async" style={{ background: studio(spec.backdrop) }} className={`aspect-square rounded-[12%] ${className}`} />
}
