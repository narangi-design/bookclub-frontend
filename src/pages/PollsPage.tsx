import '@/components/ui/DataTable.scss'
import { useState } from 'react'
import { usePolls, usePollVotes, useBooks, useAuthors, usePageTitle } from '@/hooks'
import PollCard from '@/components/polls/PollCard'
import ChoiceRow from '@/components/polls/ChoiceRow'
import FilterBar from '@/components/layout/FilterBar'
import Icon from '@/components/ui/Icon'
import { plural, pollSessions, type PollSession } from '@/utils'
import type { Book } from '@/types'

type Filter = 'all' | 'one' | 'two'

interface Session extends PollSession {
  winner_book_id: number | null
  chosenAfterTie?: Book
}

export default function PollsPage() {
  usePageTitle('Голосования за книги')
  const { data: polls   = [] } = usePolls()
  const { data: votes   = [] } = usePollVotes()
  const { data: books   = [] } = useBooks()
  const { data: authors = [] } = useAuthors()
  const [filter, setFilter] = useState<Filter>('all')

  const bookById   = Object.fromEntries(books.map(b => [b.id, b]))
  const authorById = Object.fromEntries(authors.map(a => [a.id, a.name]))

  const pollIdsWithVotes = new Set(votes.map(v => v.poll_id))

  // Books the club chose without a poll win: out of turn — rows of their own
  // between the polls; out of a tie — shown on the tied session's row
  const pollById = new Map(polls.map(p => [p.id, p]))
  const tieChoiceBySession = new Map<number, Book>()
  for (const b of books) {
    const p = b.elected_method === 'tiebreak' && b.elected_poll_id != null ? pollById.get(b.elected_poll_id) : undefined
    if (p) tieChoiceBySession.set(p.parent_poll_id ?? p.id, b)
  }
  const outOfTurn = books
    .filter(b => b.elected_method === 'decision' && b.elected_at)
    .sort((a, b) => b.elected_at!.localeCompare(a.elected_at!))

  const sessions: Session[] = pollSessions(polls)
    .filter(s => pollIdsWithVotes.has(s.stage1.id))
    .reverse()
    .map(s => ({
      ...s,
      winner_book_id: s.stage2 ? s.stage2.winner_book_id : s.stage1.winner_book_id,
      chosenAfterTie: tieChoiceBySession.get(s.stage1.id),
    }))

  const counts = {
    all: sessions.length + outOfTurn.length,
    one: sessions.filter(s => s.stage2 === null).length,
    two: sessions.filter(s => s.stage2 !== null).length,
  }

  const filtered =
    filter === 'one' ? sessions.filter(s => s.stage2 === null) :
    filter === 'two' ? sessions.filter(s => s.stage2 !== null) :
    sessions

  return (
    <div className="page">
      <div className="eyebrow eyebrow--amber">
        {sessions.length} {plural(sessions.length, ['голосование', 'голосования', 'голосований'])} · {counts.two} в два тура
      </div>
      <h1 className="page-title">Голосования</h1>

      <FilterBar
        value={filter}
        onChange={f => setFilter(f as Filter)}
        options={[
          { key: 'all', label: 'Все',       count: counts.all },
          { key: 'one', label: 'Один тур', count: counts.one },
          { key: 'two', label: 'Два тура', count: counts.two },
        ]}
      />

      <div className="dtable poll-table" style={{ '--cols': '130px minmax(0, 1fr) 130px 90px 40px' } as React.CSSProperties}>
        <div className="dtable-head poll-table-head">
          <span className="dtable-th dtable-th--sort">Дата<Icon name="chevron" size={12} stroke={2} /></span>
          <span className="dtable-th">Победитель</span>
          <span className="dtable-th">Голосовали</span>
          <span className="dtable-th">Туры</span>
          <span />
        </div>
        {withChoices(filtered, filter === 'all' ? outOfTurn : []).map(row => row.kind === 'choice'
          ? <ChoiceRow key={`choice-${row.book.id}`} book={row.book} authorById={authorById} />
          : <PollCard
              key={row.session.stage1.id}
              stage1={row.session.stage1}
              stage2={row.session.stage2}
              winner_book_id={row.session.winner_book_id}
              chosenAfterTie={row.session.chosenAfterTie}
              bookById={bookById}
              authorById={authorById}
              votes={votes}
            />)}
      </div>
    </div>
  )
}

type Row = { kind: 'session'; session: Session } | { kind: 'choice'; book: Book }

/** Newest-first sessions with the out-of-turn books merged in by date — a
 *  choice above a poll of the same day (it came after, or instead of, it). */
function withChoices(sessions: Session[], choices: Book[]): Row[] {
  const rows: Row[] = []
  let i = 0
  for (const session of sessions) {
    while (i < choices.length && choices[i].elected_at! >= session.stage1.date) rows.push({ kind: 'choice', book: choices[i++] })
    rows.push({ kind: 'session', session })
  }
  while (i < choices.length) rows.push({ kind: 'choice', book: choices[i++] })
  return rows
}
