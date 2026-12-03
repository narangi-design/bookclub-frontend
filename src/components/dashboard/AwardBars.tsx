import './AwardCard.scss'
import { useState } from 'react'
import { Link } from 'react-router-dom'

// Vote bars of the "Книга года" design (variant D), shared by the award and
// the anti-award. Their styles and theme variables live in AwardCard.scss, so
// they must sit inside an .award-card.

/** Rows shown before "Показать всех претендентов" */
const COLLAPSED_ROWS = 6

function Spark() {
  return (
    <svg className="ac-spark" aria-hidden="true" viewBox="0 0 20 20">
      <path d="M10 0C10.6 6.4 13.6 9.4 20 10C13.6 10.6 10.6 13.6 10 20C9.4 13.6 6.4 10.6 0 10C6.4 9.4 9.4 6.4 10 0Z" />
    </svg>
  )
}

export interface BarRow {
  bookId: number
  label: string
  value: number
}

/** One round's bars; winnerIds are highlighted (several on a tie). The winner's label is drawn twice — dark, and light clipped to the fill — so it reads on both. */
export function AwardBars({ rows, winnerIds, base }: { rows: BarRow[]; winnerIds: number[]; base: number }) {
  return (
    <div className="ac-bars">
      {rows.map(row => {
        const pct = base > 0 ? (row.value / base) * 100 : 0
        const isWinner = winnerIds.includes(row.bookId)
        const text = (
          <>
            {isWinner && <Spark />}
            <span className="ac-bar-count">{row.value} · {Math.round(pct)}%</span>
            <span className="ac-bar-title">{row.label}</span>
          </>
        )
        return (
          <Link key={row.bookId} to={`/books/${row.bookId}`} className={`ac-bar${isWinner ? ' ac-bar--winner' : ''}`}>
            <span className="ac-bar-fill" style={{ width: `${pct}%` }} />
            <span className="ac-bar-text">{text}</span>
            {isWinner && (
              <span className="ac-bar-text ac-bar-text--on-fill" aria-hidden="true" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}>
                {text}
              </span>
            )}
          </Link>
        )
      })}
    </div>
  )
}

export function CollapsibleBars({ rows, winnerIds, base }: { rows: BarRow[]; winnerIds: number[]; base: number }) {
  const [expanded, setExpanded] = useState(false)
  const collapsible = rows.length > COLLAPSED_ROWS
  return (
    <>
      <AwardBars rows={expanded || !collapsible ? rows : rows.slice(0, COLLAPSED_ROWS)} winnerIds={winnerIds} base={base} />
      {collapsible && (
        <button type="button" className="ac-more" onClick={() => setExpanded(e => !e)}>
          {expanded ? 'Свернуть' : 'Показать всех претендентов'}
        </button>
      )}
    </>
  )
}
