import { useId } from 'react'

/**
 * The default account picture.
 *
 * No endpoint returns a photo for an employee, so there is nothing to load. This is an
 * illustrated placeholder — a head and shoulders on a warm gradient — drawn inline so
 * it is crisp at any size and costs no request. When a profile photo exists one day,
 * this is the fallback to render while it loads or when it is missing.
 *
 * Decorative by default: the control that wraps it carries the accessible name.
 */
interface AvatarProps {
  className?: string
}

export function Avatar({ className = 'size-9' }: AvatarProps) {
  // Unique per instance: two avatars on one page must not share a gradient id.
  const gradientId = useId()

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      className={`shrink-0 rounded-full ${className}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb347" />
          <stop offset="1" stopColor="#ff8b00" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#${gradientId})`} />
      <circle cx="32" cy="25" r="11" fill="#fff0d8" />
      <path d="M10 64c1-13 10-21 22-21s21 8 22 21z" fill="#fff0d8" />
      {/* A hard hat: the one detail that says "field worker" without a face. */}
      <path d="M20 22a12 12 0 0 1 24 0z" fill="#414066" />
      <rect x="17" y="21" width="30" height="4" rx="2" fill="#2d3748" />
    </svg>
  )
}
