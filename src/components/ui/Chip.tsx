import './Chip.scss'
import type { ReactNode } from 'react'
import Spark from './Spark'

export type ChipTone = 'read' | 'queue' | 'removed' | 'gold'

interface Props {
  tone?: ChipTone
  size?: 'md' | 'sm'
  children: ReactNode
}

/** The one chip on the site: status, book of the year. Same height in every
 *  tone; gold always carries the spark. md — pages and tables, sm — tiles, phone. */
export default function Chip({ tone = 'read', size = 'md', children }: Props) {
  return (
    <span className={`chip chip--${tone} chip--${size}`}>
      {tone === 'gold' && <Spark size={size === 'md' ? 10 : 9} />}
      {children}
    </span>
  )
}
