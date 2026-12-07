import './Shelf.scss'
import type { Spine } from '@/utils'

const SIZES = {
  sm: { h: 18, w: 6, gap: 2 },   // list rows
  xs: { h: 14, w: 5, gap: 2 },   // phone list rows
  md: { h: 22, w: 8, gap: 3 },   // phone profile
  lg: { h: 26, w: 9, gap: 3 },   // profile head
}

interface Props {
  spines: Spine[]
  size?: keyof typeof SIZES
  /** spines drawn before «+N» */
  cap?: number
}

/** A person's books as spines on a plank: one spine per book, coloured by
 *  status, slightly different heights and thicknesses; the last one leans on
 *  its neighbour, a lone book leans on a bookend. Big shelves get bands. */
export default function Shelf({ spines, size = 'sm', cap = 28 }: Props) {
  const { h, w, gap } = SIZES[size]
  const shown = spines.slice(0, cap)
  const n = shown.length
  if (n === 0) return null
  const bands = w >= 9
  return (
    <span className="shelf" role="img" aria-label={`${spines.length} книг на полке`}>
      <span className="shelf-row" style={{ height: h, gap: n === 1 ? 0 : gap }}>
        {n === 1 && <span className="shelf-end" style={{ width: Math.max(3, Math.floor(w / 2)), height: Math.round(h * 0.5) }} />}
        {shown.map((s, k) => {
          const hh = h - ((k * 11) % 7) * h / 18
          const ww = w + ((k * 5) % 3) - 1
          const last = k === n - 1
          return (
            <span key={k} className={`shelf-spine shelf-spine--${s}`}
              style={{ width: ww, height: hh, ...(last ? { transform: 'rotate(-16deg)', transformOrigin: 'bottom right', marginLeft: Math.round(hh * 0.28) } : {}) }}>
              {bands && <><span className="shelf-band" style={{ top: hh * 0.16 }} /><span className="shelf-band" style={{ bottom: hh * 0.16 }} /></>}
            </span>
          )
        })}
        {spines.length > cap && <span className="shelf-more">+{spines.length - cap}</span>}
      </span>
      <span className="shelf-plank" />
    </span>
  )
}

/** What the spine colours mean. */
export function ShelfLegend() {
  return (
    <span className="shelf-legend">
      <span><i className="shelf-spine--read" />прочитана</span>
      <span><i className="shelf-spine--to_read" />в очереди</span>
      <span><i className="shelf-spine--removed" />выбыла</span>
      <span><i className="shelf-spine--gold" />книга года</span>
    </span>
  )
}
