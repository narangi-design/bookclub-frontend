import './MemberPage.scss'
import { useParams, Link } from 'react-router-dom'
import { useBooks, useMembers, useAuthors, useRecommendations, usePageTitle } from '@/hooks'
import { memberName } from '@/utils'
import BookCardList from '@/components/layout/BookCardList'
import NotFound from '@/components/layout/NotFound'
import RecommendationCard from '@/components/recommendations/RecommendationCard'

export default function MemberPage() {
  const { id } = useParams<{ id: string }>()
  const memberId = Number(id)

  const { data: members = [], isSuccess: membersLoaded } = useMembers()
  const { data: books   = [] } = useBooks()
  const { data: authors = [] } = useAuthors()
  const { data: recommendations = [] } = useRecommendations()

  const member = members.find(u => u.id === memberId)
  usePageTitle(member ? `${memberName(member)} | История заявок` : membersLoaded ? 'Участник не найден' : '')
  if (!member) return membersLoaded ? <NotFound line="Я такого участника не знаю." /> : null

  const displayName = memberName(member)
  const authorById = Object.fromEntries(authors.map(a => [a.id, a.name]))

  const nameById = Object.fromEntries(members.map(m => [m.id, memberName(m)]))

  // Their own messages that someone saved via /recommend — not ones they saved
  const memberRecommendations = recommendations
    .filter(r => r.author_member_id === memberId)
    .toSorted((a, b) => Date.parse(b.message_date) - Date.parse(a.message_date))

  const allAdded = books.filter(b => b.added_by_member_id === memberId)

  const readBooks = allAdded
    .filter(b => b.status === 'read')
    .sort((a, b) => (b.elected_at ?? b.added_at ?? '').localeCompare(a.elected_at ?? a.added_at ?? ''))

  const proposedBooks = allAdded
    .filter(b => b.status === 'to_read')
    .sort((a, b) => (b.added_at ?? '').localeCompare(a.added_at ?? ''))

  const removedBooks = allAdded
    .filter(b => b.status === 'removed')
    .sort((a, b) => (b.added_at ?? '').localeCompare(a.added_at ?? ''))

  return (
    <div className="page">
      <div className="up-back">
        <Link to="/members" className="up-back-link">← Все участники</Link>
      </div>

      <div className="up-header">
        <div className="up-avatar">{displayName.slice(0, 2).toUpperCase()}</div>
        <div className="up-header-info">
          <h1 className="up-name">{displayName}</h1>
          <div className="up-stats">
            <div className="up-stat">
              <span className="up-stat-value">{allAdded.length}</span>
              <span className="up-stat-label">предложено книг</span>
            </div>
            {readBooks.length > 0 && (
              <div className="up-stat">
                <span className="up-stat-value">{readBooks.length}</span>
                <span className="up-stat-label">прочитано</span>
              </div>
            )}
            {proposedBooks.length > 0 && (
              <div className="up-stat">
                <span className="up-stat-value">{proposedBooks.length}</span>
                <span className="up-stat-label">в списке</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {readBooks.length > 0 && (
        <section className="section">
          <h2 className="section-title">Прочитанные книги</h2>
          <BookCardList books={readBooks} authorById={authorById} />
        </section>
      )}

      {proposedBooks.length > 0 && (
        <section className="section">
          <h2 className="section-title">Предложенные книги</h2>
          <BookCardList books={proposedBooks} authorById={authorById} />
        </section>
      )}

      {removedBooks.length > 0 && (
        <section className="section">
          <h2 className="section-title">Выбывшие книги</h2>
          <BookCardList books={removedBooks} authorById={authorById} />
        </section>
      )}

      {memberRecommendations.length > 0 && (
        <section className="section">
          <h2 className="section-title">Рекомендации</h2>
          <div className="rcp-list">
            {memberRecommendations.map(r => (
              <RecommendationCard key={r.id} rec={r} nameById={nameById} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
