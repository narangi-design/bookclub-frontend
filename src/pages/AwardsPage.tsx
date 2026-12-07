import './SurveyResultsPage.scss'
import './AwardsPage.scss'
import { useSearchParams } from 'react-router-dom'
import { useAuthors, useAwardEvents, useAwardVotes, useBooks, usePageTitle, useSurveyOpenTexts } from '@/hooks'
import ShimmerBackground from '@/components/survey/ShimmerBackground'
import { AwardHero } from '@/components/survey/AwardDecor'
import AwardYearResults from '@/components/survey/AwardYearResults'

/** Every finished "Книга года" survey, one year at a time (?year=, latest by default) */
export default function AwardsPage() {
  usePageTitle('Премии')
  const [searchParams, setSearchParams] = useSearchParams()
  const { data: books = [] } = useBooks()
  const { data: authors = [] } = useAuthors()
  const { data: awardVotes = [] } = useAwardVotes()
  const { data: awardEvents = [] } = useAwardEvents()

  const years = [...new Set(awardVotes.map(v => v.year))].sort((a, b) => b - a)
  const requested = Number(searchParams.get('year'))
  const year = years.includes(requested) ? requested : years[0]
  const { data: openTexts = [] } = useSurveyOpenTexts(year)

  const authorById = Object.fromEntries(authors.map(a => [a.id, a.name]))
  const yearEvent = awardEvents.find(e => e.year === year)

  return (
    <div className="page survey-results-page award-decor awards-page">
      <ShimmerBackground />
      <AwardHero title="Премии книжного клуба" star={false}>
        {years.length > 1 && (
          <div className="filter-row awards-years" role="tablist" aria-label="Год премии">
            {years.map(y => (
              <button
                key={y}
                type="button"
                role="tab"
                aria-selected={y === year}
                className={`filter-btn${y === year ? ' filter-btn--active' : ''}`}
                onClick={() => setSearchParams(y === years[0] ? {} : { year: String(y) }, { replace: true })}
              >
                {y}
              </button>
            ))}
          </div>
        )}
      </AwardHero>

      {year != null && (
        <div key={year} role="tabpanel">
          <AwardYearResults
            year={year}
            votes={awardVotes.filter(v => v.year === year)}
            books={books}
            authorById={authorById}
            totalVoters={yearEvent?.total_voters ?? null}
            avgBooksRead={yearEvent?.avg_books_read ?? null}
            openTexts={openTexts}
          />
        </div>
      )}
    </div>
  )
}
