import './Cover.scss'
import { useState } from 'react'

interface Props {
  url: string | null | undefined
  title: string
  width: number
  faded?: boolean
  className?: string
}

/** A book cover with cut corners (3px on thumbnails, 6px on tiles, 9px on big
 *  covers). No cover → linen plate with the title's first letters. */
export default function Cover({ url, title, width, faded, className = '' }: Props) {
  const [error, setError] = useState(false)
  const n = width < 50 ? 3 : width < 130 ? 6 : 9
  const style = { width, '--cut': `${n}px` } as React.CSSProperties
  const cls = `cover${faded ? ' cover--faded' : ''} ${className}`
  if (!url || error) {
    return (
      <span className={`${cls} cover--empty`} style={style} aria-hidden="true">
        <span style={{ fontSize: Math.max(10, Math.round(width / 5)) }}>{title.slice(0, 2)}</span>
      </span>
    )
  }
  return <img src={url} alt="" loading="lazy" className={cls} style={style} onError={() => setError(true)} />
}
