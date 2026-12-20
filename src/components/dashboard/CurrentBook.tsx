import './CurrentBook.scss'
import { Link } from 'react-router-dom'
import type { Book, Member, MemberVisibility } from '@/types'
import { CHOSEN_LABEL, chosenWithoutPoll, formatDate, memberName } from '@/utils'
import Hatch from '@/components/ui/Hatch'
import RecButton from '@/components/ui/RecButton'

interface Props {
  book: Book
  authorName?: string
  addedByMember?: Member
  memberVisibility?: MemberVisibility
  /** its number among the club's read books — «№ 98» */
  number: number
}

/** «Сейчас читаем» as a library card (формуляр): ruled lines, the values
 *  written in by hand, a «ВЫБРАНА» stamp and the cover taped on. */
export default function CurrentBook({ book, authorName, addedByMember, memberVisibility, number }: Props) {
  const stamp = book.elected_at ? formatDate(book.elected_at).replace(/\./g, '').toUpperCase() : null
  const chosen = chosenWithoutPoll(book)
  const who = book.added_by_member_id === null
    ? null
    : memberVisibility === 'visible' && addedByMember
      ? <Link to={`/members/${addedByMember.id}`} className="fm-raise member-link">{memberName(addedByMember)}</Link>
      : <Hatch width={64} height={13} seed={book.id} />

  return (
    <div className="fm">
      <div className="fm-sheet">
        <Link to={`/books/${book.id}`} className="fm-link" aria-label={book.title} />
        <div className="fm-head"><span className="fm-head-long">Формуляр · Книжный клуб · </span><span className="fm-head-short">Формуляр · </span>№ {number}</div>
        <div className="fm-row fm-row--title">
          <span className="fm-label">Название</span>
          <span className="fm-title">{book.title}</span>
        </div>
        {authorName && (
          <div className="fm-row"><span className="fm-label">Автор</span>
            <span className="fm-hand">{book.author_id != null ? <Link to={`/authors/${book.author_id}`} className="fm-raise">{authorName}</Link> : authorName}</span>
          </div>
        )}
        {book.added_at && <div className="fm-row"><span className="fm-label">В списке с</span><span className="fm-hand">{formatDate(book.added_at)}</span></div>}
        {who && <div className="fm-row"><span className="fm-label">Ведёт</span><span className="fm-hand">{who}</span></div>}
        <div className="fm-row fm-foot">
          <span className="fm-head-long">Книгу вернуть к встрече клуба · не загибать страницы</span>
          <span className="fm-head-short">Вернуть к встрече клуба</span>
        </div>
        {book.discussion_url && <div className="fm-rec"><RecButton url={book.discussion_url} /></div>}

        {stamp && (
          <div className="fm-stamp" aria-label={`Выбрана ${formatDate(book.elected_at!)}${chosen ? `, ${CHOSEN_LABEL[chosen].short}` : ''}`}>
            <div>Выбрана<br /><span>{stamp}</span>{chosen && <small>{CHOSEN_LABEL[chosen].short}</small>}</div>
          </div>
        )}
        <div className="fm-cover">
          {book.cover_url && <img src={book.cover_url} alt="" />}
          <span className="fm-tape" />
        </div>
      </div>
    </div>
  )
}
