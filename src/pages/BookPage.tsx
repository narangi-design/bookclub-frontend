import './BookPage.scss'
import { useParams, Link } from 'react-router-dom'
import { useBooks, useMembers, useAuthors, usePolls, usePollVotes, useAwardVotes, useAwardEvents, useMemberVisibility, usePageTitle } from '@/hooks'
import { formatDate, formatDuration, pollRootAppearances, buildBookHistory, memberName, plural } from '@/utils'
import NotFound from '@/components/layout/NotFound'
import BookTimeline from '@/components/layout/BookTimeline'
import Cover from '@/components/ui/Cover'
import Chip, { type ChipTone } from '@/components/ui/Chip'
import Hatch from '@/components/ui/Hatch'
import Icon from '@/components/ui/Icon'
import RecButton from '@/components/ui/RecButton'

const STATUS: Record<string, [string, ChipTone]> = {
  read: ['Прочитана', 'read'],
  to_read: ['В очереди', 'queue'],
  removed: ['Выбыла', 'removed'],
}

export default function BookPage() {
  const { id } = useParams<{ id: string }>()
  const bookId = Number(id)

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

  usePageTitle(book ? `«${book.title}», ${author?.name} | ${STATUS[book.status][0]}` : booksLoaded ? 'Книга не найдена' : '')

  // (nothing until the books have loaded, so an existing book never flashes "not found")
  if (!book) return booksLoaded ? <NotFound line="Я такой книги не знаю. Может, её ещё не добавили?" /> : null

  const [statusLabel, tone] = STATUS[book.status]
  const who = book.added_by_member_id === null ? null
    : memberVisibility === 'visible' && addedBy
      ? <Link to={`/members/${addedBy.id}`} className="member-link">{memberName(addedBy)}</Link>
      : <span className="bk-hidden"><Hatch width={80} height={12} seed={book.id} /></span>

  const facts: [string, React.ReactNode][] = [
    ...(book.added_at ? [['В списке с', formatDate(book.added_at)] as [string, React.ReactNode]] : []),
    ...(book.elected_at ? [['Выбрана', formatDate(book.elected_at)] as [string, React.ReactNode]] : []),
    ['Голосований', appearances],
    ...(who ? [['В списке благодаря', who] as [string, React.ReactNode]] : []),
  ]

  const waited = book.added_at && book.status !== 'removed'
    ? formatDuration(book.added_at, book.elected_at ?? new Date().toISOString())
    : null
  const historyNote = [
    waited && `${waited} в очереди`,
    appearances > 0 && `${appearances} ${plural(appearances, ['голосование', 'голосования', 'голосований'])}`,
  ].filter(Boolean).join(' · ')

  return (
    <div className="page">
      <Link to="/books" className="bk-back"><Icon name="back" size={16} />Все книги</Link>

      <div className="bk-hero">
        <div className="bk-cover">
          <Cover url={book.cover_url} title={book.title} width={210} faded={book.status === 'removed'} />
        </div>
        <div className="bk-info">
          <div className="bk-chips">
            <Chip tone={tone}>{statusLabel}</Chip>
            {award && <Chip tone="gold">Книга года {award.year}</Chip>}
          </div>
          <h1 className="bk-title">{book.title}</h1>
          {author && <Link to={`/authors/${author.id}`} className="bk-author">{author.name}</Link>}
        </div>
        <dl className="bk-facts">
          {facts.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        {book.discussion_url && <div className="bk-rec"><RecButton url={book.discussion_url} /></div>}
      </div>

      {history.length > 0 && (
        <section className="section">
          <div className="bk-history-head">
            <h2 className="section-title">История</h2>
            {historyNote && <span className="bk-history-note">{historyNote}</span>}
          </div>
          <BookTimeline bookId={book.id} events={history} bookById={bookById} authorById={authorNameById}
            memberById={memberById} memberVisibility={memberVisibility} />
        </section>
      )}

      {book.annotation && (
        <section className="section bk-annotation">
          <h2 className="section-title">Аннотация</h2>
          <p>{book.annotation}</p>
        </section>
      )}
    </div>
  )
}
