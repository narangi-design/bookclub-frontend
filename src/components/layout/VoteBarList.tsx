import './VoteBarList.scss'
import { Link } from 'react-router-dom'
import Spark from '@/components/ui/Spark'

export interface VoteEntry {
  key: string | number
  title: string
  subtitle?: string
  value: number
  href?: string
}

interface Props {
  entries: VoteEntry[]
  winnerKey?: string | number | null
  accentWinner?: boolean
  totalVoters?: number | null
}

/** Vote bars — the same look as the award's: cut corners, the winner in wine
 *  with the spark. The winner's label is drawn twice (dark, and light clipped
 *  to the fill) so it reads both on the fill and past it. */
export default function VoteBarList({ entries, winnerKey, totalVoters }: Props) {
  const barBase = totalVoters ?? Math.max(...entries.map(e => e.value))

  return (
    <div className="vote-bar-list">
      {entries.map(entry => {
        const isWinner = entry.key === winnerKey
        const pct = barBase > 0 ? Math.min(100, (entry.value / barBase) * 100) : 0
        const text = (
          <>
            {isWinner && <Spark size={11} />}
            <span className="vbl-count">{entry.value} · {Math.round(pct)}%</span>
            <span className="vbl-title">{entry.title}</span>
          </>
        )
        const inner = (
          <>
            <span className="vbl-bar" style={{ width: `${Math.max(pct, 1)}%` }} />
            <span className="vbl-inner">{text}</span>
            {isWinner && (
              <span className="vbl-inner vbl-inner--on-fill" aria-hidden="true" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}>{text}</span>
            )}
          </>
        )
        const cls = `vbl-row${isWinner ? ' vbl-row--winner' : ''}`
        return entry.href
          ? <Link key={entry.key} to={entry.href} className={cls}>{inner}</Link>
          : <div key={entry.key} className={cls}>{inner}</div>
      })}
    </div>
  )
}
