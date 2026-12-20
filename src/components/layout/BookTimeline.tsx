import './BookTimeline.scss'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Book, BookHistoryEvent, Member, MemberVisibility, PollVote } from '@/types'
import { CHOSEN_LABEL, formatDate, memberName, plural, pollVotesToEntries } from '@/utils'
import Hatch from '@/components/ui/Hatch'
import Icon from '@/components/ui/Icon'
import Spark from '@/components/ui/Spark'
import VoteRounds from './VoteRounds'

interface Props {
  bookId: number
  events: BookHistoryEvent[]
  bookById: Record<number, Book>
  authorById: Record<number, string>
  memberById: Record<number, Member>
  memberVisibility: MemberVisibility
}

/** A book's history as a ribbon: newest first, a cut-square node per event —
 *  white: a lost poll, wine: the win (or a choice without one), gold: book
 *  of the year, green: added. */
export default function BookTimeline({ bookId, events, bookById, authorById, memberById, memberVisibility }: Props) {
  if (events.length === 0) return null
  return (
    <div className="book-timeline">
      {events.map(event => (
        <TimelineNode key={eventKey(event)} bookId={bookId} event={event} bookById={bookById}
          authorById={authorById} memberById={memberById} memberVisibility={memberVisibility} />
      ))}
    </div>
  )
}

function eventKey(event: BookHistoryEvent): string {
  switch (event.type) {
    case 'poll': return `poll-${event.session_id}`
    case 'award': return `award-${event.year}`
    case 'chosen': return 'chosen'
    case 'added': return 'added'
    case 'removed': return 'removed'
  }
}

/** Several books share the top (non-zero) score — a tie nothing settled in the poll itself */
const isTie = (byVotes: PollVote[]) => byVotes.length > 1 && byVotes[0].votes_count > 0 && byVotes[1].votes_count === byVotes[0].votes_count

const votesWord = (n: number) => `${n} ${plural(n, ['голос', 'голоса', 'голосов'])}`

function TimelineNode({ bookId, event, bookById, authorById, memberById, memberVisibility }: Omit<Props, 'events'> & { event: BookHistoryEvent }) {
  const [isOpen, setIsOpen] = useState(event.type === 'poll' && event.is_win)

  const shell = (kind: string, date: string | null, text: React.ReactNode, body?: React.ReactNode) => (
    <div className={`bt-item bt-item--${kind}`}>
      <span className="bt-node" />
      <div className={`bt-card${body && isOpen ? ' bt-card--open' : ''}`}>
        {body ? (
          <button className="bt-row bt-row--button" onClick={() => setIsOpen(o => !o)} aria-expanded={isOpen}>
            <span className="bt-date">{date && formatDate(date)}</span>
            <span className="bt-label">{text}</span>
            <Icon name="chevron" size={16} className="bt-chevron" />
          </button>
        ) : (
          <div className="bt-row">
            <span className="bt-date">{date && formatDate(date)}</span>
            <span className="bt-label">{text}</span>
          </div>
        )}
        {body && isOpen && <div className="bt-body">{body}</div>}
      </div>
    </div>
  )

  if (event.type === 'removed') return shell('removed', null, 'Выбыла из очереди')

  if (event.type === 'chosen') return shell('win', event.date, CHOSEN_LABEL[event.method].full)

  if (event.type === 'added') {
    const addedBy = event.added_by_member_id != null ? memberById[event.added_by_member_id] : null
    const who = event.added_by_member_id === null ? null
      : memberVisibility === 'visible' && addedBy
        ? <Link to={`/members/${addedBy.id}`} className="member-link">{memberName(addedBy)}</Link>
        : <span className="bt-who"><Hatch width={70} seed={bookId} /></span>
    return shell('added', event.date, <>Добавлена в очередь{who && <> — от {who}</>}</>)
  }

  if (event.type === 'award') {
    const score = event.round2_votes ?? event.liked_votes
    return shell('award', null, (
      <><Spark size={12} />Книга года {event.year}
        <span className="bt-soft">{' — '}{votesWord(score)}{event.total_voters ? ` из ${event.total_voters}` : ''}{event.round2_votes != null ? ' во втором туре' : ''}</span>
      </>
    ))
  }

  // poll
  const byVotes = (vs: PollVote[]) => [...vs].sort((a, b) => b.votes_count - a.votes_count)
  const s1Votes = byVotes(event.votes.filter(v => v.poll_id === event.stage1.id))
  const s2Votes = event.stage2 ? byVotes(event.votes.filter(v => v.poll_id === event.stage2!.id)) : []
  const decisive = event.stage2 && s2Votes.length ? s2Votes : s1Votes
  const decisivePoll = event.stage2 && s2Votes.length ? event.stage2 : event.stage1
  const mine = decisive.find(v => v.book_id === bookId)?.votes_count ?? s1Votes.find(v => v.book_id === bookId)?.votes_count ?? 0
  const winnerId = decisivePoll.winner_book_id
  const winner = winnerId != null ? bookById[winnerId] : null
  const toEntries = (vs: PollVote[]) => pollVotesToEntries(vs, bookById, authorById)

  const text = event.is_win
    ? <><Spark size={12} />Победа{event.stage2 ? ' во втором туре' : ''} — {votesWord(mine)}{decisivePoll.total_voters ? ` из ${decisivePoll.total_voters}` : ''}</>
    : <>Голосование — {votesWord(mine)}{winner ? <>, клуб выбрал «{winner.title}»</> : isTie(decisive) ? ', ничья' : ', без победителя'}</>

  return shell(event.is_win ? 'win' : 'poll', event.date, text, (
    <VoteRounds limit={6} rounds={[
      { key: 's1', entries: toEntries(s1Votes), winnerKey: event.stage2 ? undefined : winnerId, totalVoters: event.stage1.total_voters },
      ...(event.stage2 && s2Votes.length
        ? [{ key: 's2', entries: toEntries(s2Votes), winnerKey: winnerId, totalVoters: event.stage2.total_voters, date: event.stage2.date }]
        : []),
    ]} />
  ))
}
