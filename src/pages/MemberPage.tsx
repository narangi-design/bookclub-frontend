import './MemberPage.scss'
import { useParams } from 'react-router-dom'
import { useBooks, useMembers, useAuthors, useRecommendations, useAwardVotes, usePageTitle } from '@/hooks'
import { memberName, shelfOf, bookOfYearById, firstAddedAt, monthYearGen } from '@/utils'
import NotFound from '@/components/layout/NotFound'
import PersonPage from '@/components/people/PersonPage'
import RecommendationCard from '@/components/recommendations/RecommendationCard'

export default function MemberPage() {
  const { id } = useParams<{ id: string }>()
  const memberId = Number(id)

  const { data: members = [], isSuccess: membersLoaded } = useMembers()
  const { data: books   = [] } = useBooks()
  const { data: authors = [] } = useAuthors()
  const { data: awardVotes = [] } = useAwardVotes()
  const { data: recommendations = [] } = useRecommendations()

  const member = members.find(u => u.id === memberId)
  usePageTitle(member ? `${memberName(member)} | История заявок` : membersLoaded ? 'Участник не найден' : '')
  if (!member) return membersLoaded ? <NotFound line="Я такого участника не знаю." /> : null

  const authorById = Object.fromEntries(authors.map(a => [a.id, a.name]))
  const nameById = Object.fromEntries(members.map(m => [m.id, memberName(m)]))
  const yearOf = bookOfYearById(awardVotes)
  const own = books.filter(b => b.added_by_member_id === memberId)
  const since = firstAddedAt(own)
  const full = member.telegram_fullname?.trim()

  // Their own messages that someone saved via /recommend — not ones they saved
  const memberRecommendations = recommendations
    .filter(r => r.author_member_id === memberId)
    .toSorted((a, b) => Date.parse(b.message_date) - Date.parse(a.message_date))

  return (
    <PersonPage
      back={{ to: '/members', label: 'Все участники' }}
      name={full || member.telegram_username || '—'}
      sub={full && member.telegram_username ? `@${member.telegram_username}` : undefined}
      eyebrow={since ? `В клубе с ${monthYearGen(since)}` : 'Участник клуба'}
      shelf={shelfOf(own, yearOf)}
      books={own}
      yearOf={yearOf}
      authorOf={b => (b.author_id != null ? authorById[b.author_id] : null)}
      whoOf={() => memberName(member)}
    >
      {memberRecommendations.length > 0 && (
        <section className="pp-section">
          <h2 className="pp-section-title">Рекомендации<span className="pp-count">{memberRecommendations.length}</span></h2>
          <div className="rcp-list">
            {memberRecommendations.map(r => (
              <RecommendationCard key={r.id} rec={r} nameById={nameById} />
            ))}
          </div>
        </section>
      )}
    </PersonPage>
  )
}
