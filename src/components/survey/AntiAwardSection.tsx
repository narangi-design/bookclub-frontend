import './AntiAwardSection.scss'
import { Link } from 'react-router-dom'
import type { AwardVote, Book } from '@/types'
import { antiAwardPodium } from '@/utils'
import CoverImage from '@/components/layout/CoverImage'
import { CollapsibleBars, type BarRow } from '@/components/dashboard/AwardBars'

interface Props {
  votes: AwardVote[]
  books: Book[]
  authorById?: Record<number, string>
  totalVoters?: number | null
}

const PLACE_LABEL = { 1: 'Антикнига года', 2: 'Второе место', 3: 'Третье место' } as const

/**
 * "Антикнига года": no ribbon — the top three as equal cards in wine-engraved
 * frames, then the vote bars with the leader in a neutral fill. Card and bar
 * styles come from AwardCard.scss.
 */
export default function AntiAwardSection({ votes, books, authorById, totalVoters }: Props) {
  const bookById = Object.fromEntries(books.map(b => [b.id, b]))
  const authorOf = (book: Book | undefined) => (book?.author_id != null ? authorById?.[book.author_id] : undefined)
  const label = (bookId: number) => {
    const book = bookById[bookId]
    const author = authorOf(book)
    return book ? `«${book.title}»${author ? `, ${author}` : ''}` : `#${bookId}`
  }

  const stageOne: BarRow[] = votes
    .filter(v => v.disliked_votes !== null)
    .sort((a, b) => (b.disliked_votes ?? 0) - (a.disliked_votes ?? 0))
    .map(v => ({ bookId: v.book_id, label: label(v.book_id), value: v.disliked_votes ?? 0 }))

  if (stageOne.length === 0) return null

  const podium = antiAwardPodium(votes).filter(p => bookById[p.vote.book_id])
  // All books sharing first place lead the bars
  const leaderIds = antiAwardPodium(votes).filter(p => p.place === 1).map(p => p.vote.book_id)
  const base = totalVoters ?? Math.max(0, ...stageOne.map(r => r.value))

  return (
    <div className="award-card award-card--anti anti-award-card">
      <h2 className="section-title anti-award-title">Антикнига года</h2>

      {podium.length > 0 && (
        <div className="ac-places ac-places--anti">
          {podium.map(({ vote, place, shared }) => {
            const book = bookById[vote.book_id]
            return (
              <Link key={book.id} to={`/books/${book.id}`} className={`ac-place ac-place--anti${place === 1 ? ' ac-place--anti-lead' : ''}`}>
                <span className="ac-frame">
                  <CoverImage coverSize="default" coverUrl={book.cover_url} title={book.title} />
                </span>
                <span className="ac-place-text">
                  <span className="ac-place-label">{PLACE_LABEL[place]}</span>
                  <span className="ac-place-title">{book.title}</span>
                  {authorOf(book) && <span className="ac-place-author">{authorOf(book)}</span>}
                  {shared && <span className="ac-place-note">делит место</span>}
                </span>
              </Link>
            )
          })}
        </div>
      )}

      <div className="ac-rounds">
        <CollapsibleBars rows={stageOne} winnerIds={leaderIds} base={base} />
      </div>
    </div>
  )
}
