import { avatarSvg, type AvatarSpec } from './avatarParts'

const cache = new Map<string, string>()

function url(spec: AvatarSpec): string {
  const key = Object.values(spec).join()
  let u = cache.get(key)
  if (!u) {
    u = `data:image/svg+xml,${encodeURIComponent(avatarSvg(spec))}`
    cache.set(key, u)
  }
  return u
}

export const Avatar = ({ spec, className = '' }: { spec: AvatarSpec; className?: string }) => (
  <img src={url(spec)} alt="" draggable={false} className={`aspect-square rounded-[18%] ${className}`} />
)
