import { safeUrl } from '../../utils/format'

export function Avatar({ user, size = 36, className = '' }) {
  const src = safeUrl(user?.avatar_url)
  const label = user?.display_name || user?.username || '?'
  const initial = label.charAt(0).toUpperCase()

  if (src) {
    return (
      <img
        src={src}
        alt={`${label}'s avatar`}
        width={size}
        height={size}
        loading="lazy"
        style={{ width: size, height: size }}
        className={`rounded-full object-cover border border-ac/40 bg-elevated shrink-0 ${className}`}
      />
    )
  }

  return (
    <div
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.42)) }}
      className={`rounded-full bg-elevated border border-ac/35 grid place-items-center font-display font-semibold text-ac shrink-0 ${className}`}
      aria-hidden="true"
    >
      {initial}
    </div>
  )
}
