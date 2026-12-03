import './AwardCard.scss'
import { Link } from 'react-router-dom'
import type { AwardVote, Book } from '@/types'
import { awardPodium, plural } from '@/utils'
import CoverImage from '@/components/layout/CoverImage'
import starsScatter from '@/assets/award/gold-stars-scatter.webp'
import { AwardBars, CollapsibleBars, type BarRow } from './AwardBars'

interface Props {
  year: number
  votes: AwardVote[]
  books: Book[]
  authorById?: Record<number, string>
  totalVoters?: number | null
  /** wine: the latest year; gold: past years on the awards page */
  theme?: 'wine' | 'gold'
}

const PLACE_LABEL = { 2: 'Второе место', 3: 'Третье место' } as const

/** The "Книга года" block: the winner on a ribbon, second and third place, then the vote bars */
export default function AwardCard({ year, votes, books, authorById, totalVoters, theme = 'wine' }: Props) {
  const bookById = Object.fromEntries(books.map(b => [b.id, b]))
  const authorOf = (book: Book | undefined) => (book?.author_id != null ? authorById?.[book.author_id] : undefined)
  const label = (bookId: number) => {
    const book = bookById[bookId]
    const author = authorOf(book)
    return book ? `«${book.title}»${author ? `, ${author}` : ''}` : `#${bookId}`
  }

  const winnerVote = votes.find(v => v.is_winner)
  const winner = winnerVote ? bookById[winnerVote.book_id] : undefined
  const winnerId = winnerVote?.book_id ?? null
  const podium = awardPodium(votes).filter(p => bookById[p.vote.book_id])

  const stageOne: BarRow[] = [...votes]
    .sort((a, b) => b.liked_votes - a.liked_votes)
    .map(v => ({ bookId: v.book_id, label: label(v.book_id), value: v.liked_votes }))
  const runoff: BarRow[] = votes
    .filter(v => v.round2_votes !== null)
    .sort((a, b) => (b.round2_votes ?? 0) - (a.round2_votes ?? 0))
    .map(v => ({ bookId: v.book_id, label: label(v.book_id), value: v.round2_votes ?? 0 }))
  const base = totalVoters ?? Math.max(0, ...votes.map(v => Math.max(v.liked_votes, v.round2_votes ?? 0)))

  return (
    <div className={`award-card award-card--${theme}`}>
      {winner && (
        <div className="ac-top">
          <Link to={`/books/${winner.id}`} className="ac-ribbon">
            <span className="ac-ribbon-bg" aria-hidden="true" />
            <img className="ac-stars ac-stars--left" src={starsScatter} alt="" aria-hidden="true" />
            <span className="ac-winner-cover">
              <span className="ac-frame">
                <CoverImage coverSize="large" coverUrl={winner.cover_url} title={winner.title} />
              </span>
            </span>
            <span className="ac-winner-text">
              <span className="ac-eyebrow">Книга года {year}</span>
              <span className="ac-winner-title">{winner.title}</span>
              {authorOf(winner) && <span className="ac-winner-author">{authorOf(winner)}</span>}
            </span>
            <img className="ac-stars ac-stars--right" src={starsScatter} alt="" aria-hidden="true" />
          </Link>

          {podium.length > 0 && (
            <div className="ac-places">
              {podium.map(({ vote, place, shared, stageOneVotes }) => {
                const book = bookById[vote.book_id]
                return (
                  <Link key={vote.book_id} to={`/books/${book.id}`} className={`ac-place ac-place--${place}`}>
                    <span className="ac-frame">
                      <CoverImage coverSize="default" coverUrl={book.cover_url} title={book.title} />
                    </span>
                    <span className="ac-place-text">
                      <span className="ac-place-label">{PLACE_LABEL[place]}</span>
                      <span className="ac-place-title">{book.title}</span>
                      {authorOf(book) && <span className="ac-place-author">{authorOf(book)}</span>}
                      {shared && <span className="ac-place-note">делит место</span>}
                      {stageOneVotes !== null && (
                        <span className="ac-place-note">{stageOneVotes} {plural(stageOneVotes, ['голос', 'голоса', 'голосов'])} в первом этапе</span>
                      )}
                    </span>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      )}

      {runoff.length > 0 ? (
        <div className="ac-rounds">
          <span className="ac-round-label">Итог</span>
          <AwardBars rows={runoff} winnerIds={winnerId != null ? [winnerId] : []} base={base} />
          <hr className="ac-divider" />
          <span className="ac-round-label">Этап I</span>
          <CollapsibleBars rows={stageOne} winnerIds={[]} base={base} />
        </div>
      ) : (
        <div className="ac-rounds">
          <CollapsibleBars rows={stageOne} winnerIds={winnerId != null ? [winnerId] : []} base={base} />
        </div>
      )}
    </div>
  )
}
