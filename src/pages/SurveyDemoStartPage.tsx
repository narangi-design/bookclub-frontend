import './SurveyPage.scss'
import ShimmerBackground from '@/components/survey/ShimmerBackground'
import { AwardHero } from '@/components/survey/AwardDecor'
import { useState, type FormEvent } from 'react'
import BookMultiSelect from '@/components/survey/BookMultiSelect'
import RangeSlider from '@/components/survey/RangeSlider'
import { usePageTitle, useSaveStatus } from '@/hooks'
import { useSurveyDemoData } from './useSurveyDemoData'
import { SurveyAnsweredNote } from './SurveyPage'
import { SaveStatusNote } from '@/components/layout/SavedNote'

const DEMO_SAVED_AT = '2026-12-03T18:00:00Z'

// Mock of the "survey is open" state, for design review — the current
// survey's real candidates with mock picks (see useSurveyDemoData); no hooks
// that read auth or write anything. Not linked from the nav;
// open /survey/demo-start directly.
export default function SurveyDemoStartPage() {
  usePageTitle('Книга года (демо)')
  const { books, authorById, response } = useSurveyDemoData()
  // null = untouched, show the mock pick (mapped onto whichever books loaded)
  const [favoriteIds, setFavoriteIds] = useState<number[] | null>(null)
  const [leastFavoriteIds, setLeastFavoriteIds] = useState<number[] | null>(null)
  const [booksReadCount, setBooksReadCount] = useState<number | null>(response.books_read_count)
  const [openText, setOpenText] = useState(response.open_text ?? '')
  const save = useSaveStatus()
  // starts as a past save; a demo "save" moves it to now, like the real page
  const [savedAt, setSavedAt] = useState(DEMO_SAVED_AT)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    save.run(Promise.resolve()).then(() => setSavedAt(new Date().toISOString()))
  }

  return (
    <div className="page survey-page award-decor">
      <ShimmerBackground />
      <AwardHero title="Книга года 2026" />
      {/* The demo plays a member who has already answered (the mock picks) */}
      <div className="section">
        <SurveyAnsweredNote savedAt={savedAt} deadline="2027-01-10T23:59:59+03:00" />
      </div>

      <form onSubmit={handleSubmit} className="survey-form">
        <section className="section">
          <h2 className="section-title">Любимые книги года</h2>
          <p className="survey-hint">Выбирай все книги, которые запали тебе в душу в этом году</p>
          <BookMultiSelect books={books} selectedIds={favoriteIds ?? response.favorite_book_ids} onChange={setFavoriteIds} authorById={authorById} />
        </section>

        <section className="section">
          <h2 className="section-title">Нелюбимые книги года</h2>
          <p className="survey-hint">Жми на все книги, которые неплохо было бы никогда не читать</p>
          <BookMultiSelect books={books} selectedIds={leastFavoriteIds ?? response.least_favorite_book_ids} onChange={setLeastFavoriteIds} authorById={authorById} />
        </section>

        <section className="section">
          <RangeSlider
            label="Сколько книг ты прочитал(а) в этом году?"
            max={books.length}
            value={booksReadCount}
            onChange={setBooksReadCount}
          />
        </section>

        <section className="section">
          <h2 className="section-title">Напиши что-нибудь</h2>
          <textarea
            className="survey-textarea"
            value={openText}
            onChange={e => setOpenText(e.target.value)}
            placeholder="Необязательное поле, но клубу будет приятно."
            rows={4}
          />
        </section>

        <div className="survey-actions">
          <button type="submit" className="survey-submit" disabled={save.status === 'saving'}>Сохранить ответ</button>
          <SaveStatusNote status={save.status} saved="Ответ сохранён" />
        </div>
      </form>
    </div>
  )
}
