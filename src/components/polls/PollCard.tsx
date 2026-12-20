import './PollCard.scss'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CHOSEN_LABEL, formatTableDate, plural, pollVotesToEntries, sessionVoters } from '@/utils'
import type { Book, Poll, PollVote } from '@/types'
import VoteRounds from '@/components/layout/VoteRounds'
import Cover from '@/components/ui/Cover'
import Icon from '@/components/ui/Icon'

interface Props {
  stage1: Poll
  stage2: Poll | null
  winner_book_id: number | null
  /** the book the club picked itself out of this session's tie («выбор после ничьей») */
  chosenAfterTie?: Book
  bookById: Record<number, Book>
  authorById: Record<number, string>
  votes: PollVote[]
}

/** One poll session as a row of the polls table; opens into its vote bars. */
export default function PollCard({ stage1, stage2, winner_book_id, chosenAfterTie, bookById, authorById, votes }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const winner = winner_book_id != null ? bookById[winner_book_id] : null
  const shown = winner ?? chosenAfterTie ?? null

  const byVotes = (vs: PollVote[]) => [...vs].sort((a, b) => b.votes_count - a.votes_count)
  const s1Votes = byVotes(votes.filter(v => v.poll_id === stage1.id))
  const s2Votes = stage2 ? byVotes(votes.filter(v => v.poll_id === stage2.id)) : []
  const toEntries = (vs: PollVote[]) => pollVotesToEntries(vs, bookById, authorById)
  const rounds = stage2 && s2Votes.length ? 2 : 1
  const voters = sessionVoters({ stage1, stage2 })

  return (
    <div className={`poll-row${isOpen ? ' poll-row--open' : ''}`}>
      <button className="dtable-row poll-row-head" onClick={() => setIsOpen(o => !o)} aria-expanded={isOpen}>
        <span className="dtable-date dtable-date--ink">{formatTableDate(stage1.date)}</span>
        <span className="poll-row-winner">
          {shown
            ? <>
                <Cover url={shown.cover_url} title={shown.title} width={36} />
                <span className="poll-row-names">
                  <span className="dtable-title">{shown.title}</span>
                  <span className="poll-row-author">
                    {[shown.author_id != null ? authorById[shown.author_id] : null,
                      winner ? null : CHOSEN_LABEL.tiebreak.full.toLowerCase()].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </>
            : <span className="poll-row-author">без победителя</span>}
        </span>
        <span className="poll-row-num">
          {voters ?? '—'}
          <span className="poll-row-unit"> {voters != null && plural(voters, ['голосовал', 'голосовали', 'голосовали'])}</span>
        </span>
        <span className="poll-row-num">
          {rounds}<span className="poll-row-unit"> {plural(rounds, ['тур', 'тура', 'туров'])}</span>
        </span>
        <Icon name="chevron" size={16} className="poll-row-chevron" />
      </button>

      {isOpen && (
        <div className="poll-row-body">
          {shown && <Link to={`/books/${shown.id}`} className="poll-row-link">О книге «{shown.title}»<Icon name="back" size={14} className="icon-forward" /></Link>}
          <VoteRounds limit={7} rounds={[
            { key: 's1', entries: toEntries(s1Votes), winnerKey: rounds === 2 ? undefined : winner_book_id, totalVoters: stage1.total_voters },
            ...(rounds === 2 ? [{ key: 's2', entries: toEntries(s2Votes), winnerKey: winner_book_id, totalVoters: stage2!.total_voters, date: stage2!.date }] : []),
          ]} />
        </div>
      )}
    </div>
  )
}
