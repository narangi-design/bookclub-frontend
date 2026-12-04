import type { ReactNode } from 'react'
import type { AwardVote, Book } from '@/types'
import AwardCard from '@/components/dashboard/AwardCard'
import AntiAwardSection from '@/components/survey/AntiAwardSection'
import OpenTextCloud from '@/components/survey/OpenTextCloud'
import YearNominations from '@/components/survey/YearNominations'
import { DecorFinale, EngravedDivider } from '@/components/survey/AwardDecor'

interface Props {
  year: number
  /** That year's award_votes rows — finalize_survey writes one per candidate, so also the year's book count */
  votes: AwardVote[]
  books: Book[]
  authorById: Record<number, string>
  totalVoters: number | null
  /** null where the year's survey answers weren't kept (2023): the plaque is left out */
  avgBooksRead: number | null
  openTexts: string[]
  /** Shown in place of the award while its second round is still going */
  awardPending?: ReactNode
}

/**
 * One year's results, in the same order wherever they appear (the awards
 * catalog, the current year's results page, the demo): the award, the
 * nominations and numbers, the anti-award, the open texts. Meant to sit
 * inside an .award-decor page.
 */
export default function AwardYearResults({
  year, votes, books, authorById, totalVoters, avgBooksRead, openTexts, awardPending,
}: Props) {
  const hasAntiAward = votes.some(v => v.disliked_votes !== null)

  return (
    <>
      {awardPending ?? (
        <AwardCard year={year} votes={votes} books={books} authorById={authorById} totalVoters={totalVoters} />
      )}

      <EngravedDivider />
      <YearNominations
        year={year}
        votes={votes}
        authorById={authorById}
        totalVoters={totalVoters}
        avgBooksRead={avgBooksRead}
      />

      {hasAntiAward && (
        <>
          <EngravedDivider />
          <AntiAwardSection votes={votes} books={books} authorById={authorById} totalVoters={totalVoters} />
        </>
      )}

      {openTexts.length > 0 && (
        <section className="section">
          <h2 className="section-title">Ваши послания</h2>
          <OpenTextCloud texts={openTexts} />
        </section>
      )}

      <DecorFinale />
    </>
  )
}
