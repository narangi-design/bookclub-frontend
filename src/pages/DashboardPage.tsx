import './DashboardPage.scss'
import { Link } from 'react-router-dom'
import { useBooks, useClubStatus, useMembers, useAwardVotes, useAwardEvents, useAuthors, useMemberVisibility, usePageTitle } from '@/hooks'
import { memberName, plural, formatDate, firstElectedAt, queueYears, monthYearGen, countsOf, isActive } from '@/utils'
import AwardCard from '@/components/dashboard/AwardCard'
import CurrentBook from '@/components/dashboard/CurrentBook'
import Greeting from '@/components/dashboard/Greeting'
import StatNumberCard from '@/components/layout/StatNumberCard'
import BookTile from '@/components/ui/BookTile'
import Hatch from '@/components/ui/Hatch'
import Icon from '@/components/ui/Icon'

export default function DashboardPage() {
  usePageTitle()
  const memberVisibility = useMemberVisibility()
  const { data: books       = [] } = useBooks()
  const { data: members     = [] } = useMembers()
  const { data: awardVotes  = [] } = useAwardVotes()
  const { data: awardEvents = [] } = useAwardEvents()
  const { data: authors     = [] } = useAuthors()
  const { data: clubStatus }        = useClubStatus()

  const authorById = Object.fromEntries(authors.map(a => [a.id, a.name]))
  const memberById = Object.fromEntries(members.map(m => [m.id, m]))

  const readBooks    = books.filter(b => b.status === 'read')
  const toReadBooks  = books.filter(b => b.status === 'to_read')
  const removedCount = books.filter(b => b.status === 'removed').length
  const first        = firstElectedAt(books)
  const ahead        = queueYears(books)
  // same rule as the members list: someone with a read or waiting book
  const activeCount  = members.filter(m => isActive(countsOf(books.filter(b => b.added_by_member_id === m.id)))).length

  const byElected = readBooks
    .filter(b => b.elected_at !== null)
    .sort((a, b) => (b.elected_at ?? '').localeCompare(a.elected_at ?? ''))
  // The current book is the api's call (/api/club-status), not recomputed here
  const currentBook    = books.find(b => b.id === clubStatus?.current_book?.id)
  const currentAddedBy = members.find(u => u.id === currentBook?.added_by_member_id)
  const recentBooks    = byElected.filter(b => b.id !== currentBook?.id).slice(0, 6)

  // Only the latest "Книга года" here; all years are on /awards
  const latestAwardYear = awardVotes.length > 0 ? Math.max(...awardVotes.map(v => v.year)) : null

  return (
    <div className="page">
      {first && (
        <div className="eyebrow eyebrow--amber">
          С {first.slice(0, 4)} года · {readBooks.length} {plural(readBooks.length, ['прочитанная книга', 'прочитанные книги', 'прочитанных книг'])}
        </div>
      )}
      <h1 className="page-title">Привет, мы&nbsp;— книжный клуб!</h1>

      <Greeting />

      <div className="stats-row">
        <StatNumberCard value={books.length} href="/books"
          label={plural(books.length, ['Книга в списке', 'Книги в списке', 'Книг в списке'])}
          sub={removedCount ? `из них ${removedCount} ${plural(removedCount, ['выбыла', 'выбыли', 'выбыли'])}` : undefined} />
        <StatNumberCard value={readBooks.length} label="Прочитано" href="/books?status=read"
          sub={first ? `с ${monthYearGen(first)} года` : undefined} />
        <StatNumberCard value={toReadBooks.length} label="Предстоит прочитать" href="/books?status=to_read"
          sub={ahead ? `${plural(ahead, ['год', 'года', 'лет'])} на ${ahead} вперёд` : undefined} />
        <StatNumberCard value={activeCount} href="/members" blur={memberVisibility === 'blur'}
          label={memberVisibility === 'blur' ? 'Активных участников' : plural(activeCount, ['Активный участник', 'Активных участника', 'Активных участников'])}
          sub={memberVisibility === 'blur' ? 'видно после входа' : undefined} />
      </div>

      {currentBook && (
        <section className="section">
          <h2 className="section-title">Сейчас читаем</h2>
          <CurrentBook
            book={currentBook}
            number={readBooks.length}
            authorName={currentBook.author_id != null ? authorById[currentBook.author_id] : undefined}
            addedByMember={currentAddedBy}
            memberVisibility={memberVisibility}
          />
        </section>
      )}

      {recentBooks.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">Последние прочитанные</h2>
            <Link to="/books?status=read" className="section-head-link">Все книги<Icon name="back" size={16} className="icon-forward" /></Link>
          </div>
          <div className="dash-tiles">
            {recentBooks.map(b => {
              const m = b.added_by_member_id != null ? memberById[b.added_by_member_id] : undefined
              const who = b.added_by_member_id == null ? undefined
                : memberVisibility === 'visible' && m ? memberName(m) : <Hatch width={64} height={10} seed={b.id} />
              return (
                <BookTile key={b.id} book={b} who={who}
                  author={b.author_id != null ? authorById[b.author_id] : null}
                  dateLine={`выбрана ${formatDate(b.elected_at!)}`} />
              )
            })}
          </div>
        </section>
      )}

      {latestAwardYear != null && (
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">Книга года</h2>
            <Link to="/awards" className="section-head-link">Все премии<Icon name="back" size={16} className="icon-forward" /></Link>
          </div>
          <AwardCard
            year={latestAwardYear}
            votes={awardVotes.filter(v => v.year === latestAwardYear)}
            books={books}
            authorById={authorById}
            totalVoters={awardEvents.find(e => e.year === latestAwardYear)?.total_voters ?? null}
          />
        </section>
      )}
    </div>
  )
}
