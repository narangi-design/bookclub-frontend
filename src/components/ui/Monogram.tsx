import './Monogram.scss'
import { initials } from '@/utils'

/** Initials on a wine plate with cut corners — people lists, profiles, account. */
export default function Monogram({ name, size = 36, letters = 2 }: { name: string; size?: number; letters?: 1 | 2 }) {
  const text = initials(name).slice(0, letters) || '·'
  const cut = Math.max(5, Math.round(size / 6))
  return (
    <span className={`monogram${size < 30 ? ' monogram--sans' : ''}`} aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * (size < 30 ? 0.5 : 0.4)), '--cut': `${cut}px` } as React.CSSProperties}>
      {text}
    </span>
  )
}
