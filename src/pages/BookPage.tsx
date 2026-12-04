import './BookPage.scss'
import { useParams, Link } from 'react-router-dom'
import { useBooks, useMembers, useAuthors, usePolls, usePollVotes, useAwardVotes, useAwardEvents, useMemberVisibility, usePageTitle } from '@/hooks'
import { useAuth } from '@/context/AuthContext'
import { formatDate, pollRootAppearances, buildBookHistory, memberName } from '@/utils'
import CoverImage from '@/components/layout/CoverImage'
import NotFound from '@/components/layout/NotFound'
import BookTimeline from '@/components/layout/BookTimeline'

const STATUS_LABEL: Record<string, string> = {
  read: 'Прочитана',
  to_read: 'В списке',
  removed: 'Выбыла',
}

export default function BookPage() {
  const { id } = useParams<{ id: string }>()
  const bookId = Number(id)

  const { isAuthed } = useAuth()
  const memberVisibility = useMemberVisibility()
  const { data: books = [], isSuccess: booksLoaded } = useBooks()
  const { data: members = [] } = useMembers()
  const { data: authors = [] } = useAuthors()
  const { data: polls = [] } = usePolls()
  const { data: pollVotes = [] } = usePollVotes()
  const { data: awardVotes = [] } = useAwardVotes()
  const { data: awardEvents = [] } = useAwardEvents()

  const book = books.find(b => b.id === bookId)

  const authorById = Object.fromEntries(authors.map(a => [a.id, a]))
  const authorNameById = Object.fromEntries(authors.map(a => [a.id, a.name]))
  const memberById = Object.fromEntries(members.map(u => [u.id, u]))
  const bookById = Object.fromEntries(books.map(b => [b.id, b]))

  const history = book ? buildBookHistory(book, polls, pollVotes, awardVotes, awardEvents) : []

  const author = book?.author_id != null ? authorById[book.author_id] : null
  const addedBy = book?.added_by_member_id != null ? memberById[book.added_by_member_id] : null

  const appearances = pollRootAppearances(bookId, pollVotes, polls)

  const award = awardVotes.find(v => v.book_id === bookId && v.is_winner)

  usePageTitle(book ? `«${book.title}», ${author?.name} | ${STATUS_LABEL[book.status]}` : booksLoaded ? 'Книга не найдена' : '')

  // (nothing until the books have loaded, so an existing book never flashes "not found")
  if (!book) return booksLoaded ? <NotFound line="Я такой книги не знаю. Может, её ещё не добавили?" /> : null
  
  return (
    <div className="page">
      <div className="bp-back">
        <Link to="/books" className="bp-back-link">← Все книги</Link>
      </div>

      <div className="bp-hero">
        <div className="bp-cover">
          <CoverImage coverSize="large" coverUrl={book.cover_url} title={book.title} />
        </div>

        <div className="bp-info">
          <div className="bp-status-row">
            <span className={`bp-status bp-status--${book.status}`}>{STATUS_LABEL[book.status]}</span>
            {award && (
              <span className="bp-award">Книга года {award.year}</span>
            )}
          </div>

          <h1 className="bp-title">{book.title}</h1>

          {author && (
            <Link to={`/authors/${author.id}`} className="bp-author">
              {author.name}
            </Link>
          )}

          {book.country && <p className="bp-country">{book.country}</p>}

          <dl className="bp-meta">
            {(memberVisibility === 'visible' ? addedBy : book.added_by_member_id !== null) && (
              <>
                <dt>В списке благодаря</dt>
                <dd>
                  {memberVisibility === 'visible' && addedBy
                    ? <Link to={`/members/${addedBy.id}`} className="member-link">{memberName(addedBy)}</Link>
                    : <span className="member-blur">Участник</span>
                  }
                </dd>
              </>
            )}
            {book.added_at && (
              <>
                <dt>Добавлена</dt>
                <dd>{formatDate(book.added_at)}</dd>
              </>
            )}
            {book.elected_at && (
              <>
                <dt>Выбрана</dt>
                <dd>{formatDate(book.elected_at)}</dd>
              </>
            )}
            <>
              <dt>Голосований</dt>
              <dd>{appearances}</dd>
            </>
          </dl>

          {book.discussion_url && isAuthed && (
            <a href={book.discussion_url} className="bp-discussion-link" target="_blank" rel="noopener noreferrer">
              Запись обсуждения →
            </a>
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="bp-history">
          <h2 className="section-title">История</h2>
          <BookTimeline
            events={history}
            bookById={bookById}
            authorById={authorNameById}
            memberById={memberById}
            memberVisibility={memberVisibility}
          />
        </div>
      )}

      {book.annotation && (
        <div className="bp-annotation">
          <h2 className="section-title">Аннотация</h2>
          <p className="bp-annotation-text">{book.annotation}</p>
        </div>
      )}
    </div>
  )
}
