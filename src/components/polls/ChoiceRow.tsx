import { Link } from 'react-router-dom'
import { CHOSEN_LABEL, formatTableDate } from '@/utils'
import type { Book } from '@/types'
import Cover from '@/components/ui/Cover'

interface Props {
  book: Book
  authorById: Record<number, string>
}

/** A book chosen out of turn, as a row between the polls: the same columns,
 *  no votes and no rounds — nothing to open. */
export default function ChoiceRow({ book, authorById }: Props) {
  const author = book.author_id != null ? authorById[book.author_id] : null
  return (
    <div className="poll-row">
      <div className="dtable-row dtable-row--link poll-row-head">
        <span className="dtable-date dtable-date--ink">{formatTableDate(book.elected_at!)}</span>
        <span className="poll-row-winner">
          <Cover url={book.cover_url} title={book.title} width={36} />
          <span className="poll-row-names">
            <span className="dtable-title">{book.title}</span>
            <span className="poll-row-author">{author ? `${author} · ` : ''}{CHOSEN_LABEL.decision.full.toLowerCase()}</span>
          </span>
        </span>
        <span className="poll-row-num">—</span>
        <span className="poll-row-num">—</span>
        <span />
        {/* last, so the phone grid's nth-child areas match a poll row's */}
        <Link to={`/books/${book.id}`} className="dtable-link" aria-label={book.title} />
      </div>
    </div>
  )
}
