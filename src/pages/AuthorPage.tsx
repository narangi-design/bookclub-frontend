import { useParams } from 'react-router-dom'
import { useBooks, useAuthors, useMembers, usePollVotes, useAwardVotes, useMemberVisibility, usePageTitle } from '@/hooks'
import NotFound from '@/components/layout/NotFound'
import PersonPage from '@/components/people/PersonPage'
import Hatch from '@/components/ui/Hatch'
import { memberName, plural, shelfOf, bookOfYearById, firstAddedAt, monthYearGen } from '@/utils'

export default function AuthorPage() {
  const memberVisibility = useMemberVisibility()
  const { id } = useParams<{ id: string }>()
  const authorId = Number(id)

  const { data: books = [] } = useBooks()
  const { data: authors = [], isSuccess: authorsLoaded } = useAuthors()
  const { data: members = [] } = useMembers()
  const { data: pollVotes = [] } = usePollVotes()
  const { data: awardVotes = [] } = useAwardVotes()

  const author = authors.find(a => a.id === authorId)
  usePageTitle(author ? `${author.name} | Что мы читаем` : authorsLoaded ? 'Автор не найден' : '')
  if (!author) return authorsLoaded ? <NotFound line="Я такого автора не знаю." /> : null

  const memberById = Object.fromEntries(members.map(m => [m.id, m]))
  const yearOf = bookOfYearById(awardVotes)
  const own = books.filter(b => b.author_id === authorId)
  const ids = new Set(own.map(b => b.id))
  const votes = pollVotes.filter(v => ids.has(v.book_id)).reduce((s, v) => s + v.votes_count, 0)
  const since = firstAddedAt(own)

  const eyebrow = ['Автор', since && `в клубе с ${monthYearGen(since)}`, votes > 0 && `${votes} ${plural(votes, ['голос', 'голоса', 'голосов'])} за всё время`]
    .filter(Boolean).join(' · ')

  return (
    <PersonPage
      back={{ to: '/authors', label: 'Все авторы' }}
      name={author.name}
      eyebrow={eyebrow}
      shelf={shelfOf(own, yearOf)}
      books={own}
      yearOf={yearOf}
      columns
      authorOf={() => author.name}
      whoOf={b => {
        if (b.added_by_member_id == null) return undefined
        const m = memberById[b.added_by_member_id]
        return memberVisibility === 'visible' && m ? memberName(m) : <Hatch width={64} height={10} seed={b.id} />
      }}
    />
  )
}
