import './SurveyResultsPage.scss'
import { usePageTitle, useSurveyMeta, useAuthors, useBooks, useAwardVotes, useAwardEvents, useTiebreak, useSurveyOpenTexts } from '@/hooks'
import { formatDate } from '@/utils'
import ShimmerBackground from '@/components/survey/ShimmerBackground'
import { AwardHero } from '@/components/survey/AwardDecor'
import AwardYearResults from '@/components/survey/AwardYearResults'

export default function SurveyResultsPage() {
  usePageTitle('Итоги премии')
  const { data: meta } = useSurveyMeta()
  const { data: books = [] } = useBooks()
  const { data: authors = [] } = useAuthors()
  const { data: awardVotes = [] } = useAwardVotes()
  const { data: awardEvents = [] } = useAwardEvents()
  const { data: tiebreak } = useTiebreak()
  const { data: openTexts = [] } = useSurveyOpenTexts()

  if (!meta) return null

  const year = meta.year
  const authorById = Object.fromEntries(authors.map(a => [a.id, a.name]))
  const yearEvent = awardEvents.find(e => e.year === year)
  const yearVotes = awardVotes.filter(v => v.year === year)

  // No award_events row yet means finalize_survey.py hasn't run — the results
  // page should look like it doesn't exist yet, not like a broken empty page.
  if (!yearEvent) {
    return (
      <div className="page survey-results-page">
        <div className="survey-results-placeholder">
          <span className="survey-hero-eyebrow">Ежегодная премия</span>
          <h1 className="page-title">Книга года {year}</h1>
          <p>Итоги ещё не подведены, загляни попозже ✨</p>
        </div>
      </div>
    )
  }

  // While the "Книга года" second round runs, its banner stands in for the award
  const openTiebreak = tiebreak && !tiebreak.resolved ? tiebreak : null

  return (
    <div className="page survey-results-page award-decor">
      <ShimmerBackground />
      <AwardHero title={`Книга года ${year}`} />

      <AwardYearResults
        year={year}
        votes={yearVotes}
        books={books}
        authorById={authorById}
        totalVoters={yearEvent.total_voters}
        avgBooksRead={yearEvent.avg_books_read}
        openTexts={openTexts}
        awardPending={openTiebreak && (
          <p className="survey-results-tiebreak-banner">
            Идёт второй тур за «Книгу года», результаты уточняются до {formatDate(openTiebreak.deadline)}
          </p>
        )}
      />
    </div>
  )
}
