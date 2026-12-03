import './SurveyResultsPage.scss'
import ShimmerBackground from '@/components/survey/ShimmerBackground'
import { AwardHero } from '@/components/survey/AwardDecor'
import AwardYearResults from '@/components/survey/AwardYearResults'
import { usePageTitle } from '@/hooks'
import { DEMO_TOTAL_VOTERS, DEMO_AVG_BOOKS_READ, DEMO_OPEN_TEXTS } from './surveyDemoData'
import { useSurveyDemoData } from './useSurveyDemoData'

const YEAR = 2026

// Static mock of the final "results are in" state — the award with a
// second round (round2_votes) and the anti-award with a tie for first, so
// both of those variants are visible for design review. No live hooks.
export default function SurveyDemoResultsPage() {
  usePageTitle('Книга года (демо: итоги)')
  const { books, authorById, awardVotes } = useSurveyDemoData()

  return (
    <div className="page survey-results-page award-decor">
      <ShimmerBackground />
      <AwardHero title={`Книга года ${YEAR}`} />

      <AwardYearResults
        year={YEAR}
        votes={awardVotes}
        books={books}
        authorById={authorById}
        totalVoters={DEMO_TOTAL_VOTERS}
        avgBooksRead={DEMO_AVG_BOOKS_READ}
        openTexts={DEMO_OPEN_TEXTS}
      />
    </div>
  )
}
