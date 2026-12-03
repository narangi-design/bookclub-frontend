import './DashboardPage.scss'
import { Link } from 'react-router-dom'
import { useBooks, useMembers, useAwardVotes, useAwardEvents, useAuthors, useMemberVisibility, usePageTitle } from '@/hooks'
import { memberName, plural } from '@/utils'
import AwardCard from '@/components/dashboard/AwardCard'
import CurrentBook from '@/components/dashboard/CurrentBook'
import StatNumberCard from '@/components/layout/StatNumberCard'
import BookCardList from '@/components/layout/BookCardList'


export default function DashboardPage() {
  usePageTitle()
  const memberVisibility = useMemberVisibility()
  const { data: books       = [] } = useBooks()
  const { data: members     = [] } = useMembers()
  const { data: awardVotes  = [] } = useAwardVotes()
  const { data: awardEvents = [] } = useAwardEvents()
  const { data: authors     = [] } = useAuthors()

  const authorById = Object.fromEntries(authors.map(a => [a.id, a.name]))
  const memberById   = Object.fromEntries(members.map(m => [m.id, memberName(m)]))

  const readBooks   = books.filter(b => b.status === 'read')
  const toReadBooks = books.filter(b => b.status === 'to_read')

  // Current book = most recently elected by date
  const currentBook      = readBooks
    .filter(b => b.elected_at !== null)
    .sort((a, b) => (b.elected_at ?? '').localeCompare(a.elected_at ?? ''))[0]
  const currentAddedBy   = members.find(u => u.id === currentBook?.added_by_member_id)

  // Last 5 read books excluding the current one
  const recentBooks = readBooks
    .filter(b => b.elected_at !== null && b.id !== currentBook?.id)
    .sort((a, b) => (b.elected_at ?? '').localeCompare(a.elected_at ?? ''))
    .slice(0, 6)

  // Only the latest "Книга года" here; all years are on /awards
  const latestAwardYear = awardVotes.length > 0 ? Math.max(...awardVotes.map(v => v.year)) : null

  return (
    <div className="page">
      <h1 className="page-title">Привет, мы книжный клуб!</h1>

      <div className="stats-row">
        <StatNumberCard value={books.length}       label={plural(books.length, ['Книга в списке', 'Книги в списке', 'Книг в списке'])}       href="/books"                  />
        <StatNumberCard value={readBooks.length}   label="Прочитано"           href="/books?status=read"      />
        <StatNumberCard value={toReadBooks.length} label="Предстоит прочитать" href="/books?status=to_read"   />
        <StatNumberCard value={members.length}     label={memberVisibility === 'blur' ? 'Активных участников' : plural(members.length, ['Активный участник', 'Активных участника', 'Активных участников'])} href="/members" blur={memberVisibility === 'blur'} />
      </div>

      {currentBook && (
        <section className="section">
          <h2 className="section-title">Сейчас читаем</h2>
          <CurrentBook
            book={currentBook}
            authorName={currentBook.author_id != null ? authorById[currentBook.author_id] : undefined}
            addedByMember={currentAddedBy}
            memberVisibility={memberVisibility}
          />
        </section>
      )}

      {recentBooks.length > 0 && (
        <section className="section">
          <h2 className="section-title">Последние прочитанные</h2>
          <BookCardList
            books={recentBooks}
            authorById={authorById}
            showCountry
            memberById={memberById}
            showMember={memberVisibility}
            showDiscussionLink
          />
        </section>
      )}

      {latestAwardYear != null && (
        <section className="section">
          <div className="award-section-head">
            <h2 className="section-title award-section-title">
              Книга года
            </h2>
            <Link to="/awards" className="award-section-link">Все премии →</Link>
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
