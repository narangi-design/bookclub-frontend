import './BookTile.scss'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Book } from '@/types'
import Chip from './Chip'
import RecButton from './RecButton'

interface Props {
  book: Book
  author?: string | null
  /** muted date line: «выбрана 21 окт. 2026», «в очереди», «выбыла» */
  dateLine?: string
  /** who proposed it — a name, a <Hatch/> for guests, or omitted */
  who?: ReactNode
  /** «Книга года» year, gold chip under the lines */
  year?: number
}

/** The one book tile: cover (+ recording badge), title, author, date line,
 *  «от …», optional chip. 150px on desktop, 104px on phones — set by CSS. */
export default function BookTile({ book, author, dateLine, who, year }: Props) {
  const removed = book.status === 'removed'
  return (
    <div className={`tile${removed ? ' tile--faded' : ''}`}>
      <Link to={`/books/${book.id}`} className="tile-link" aria-label={book.title} />
      <div className="tile-cover">
        {book.cover_url
          ? <img src={book.cover_url} alt="" loading="lazy" />
          : <span className="tile-cover-empty">{book.title.slice(0, 2)}</span>}
        {book.discussion_url && <RecButton url={book.discussion_url} variant="badge" />}
      </div>
      <div className="tile-title">{book.title}</div>
      {author && <div className="tile-author">{author}</div>}
      {dateLine && <div className="tile-date">{dateLine}</div>}
      {who != null && <div className="tile-who">от {who}</div>}
      {year && <div className="tile-chip"><Chip tone="gold" size="sm">Книга года {year}</Chip></div>}
    </div>
  )
}
