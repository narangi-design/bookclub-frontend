import './SurveyPage.scss'
import ShimmerBackground from '@/components/survey/ShimmerBackground'
import { AwardHero } from '@/components/survey/AwardDecor'
import { useState, type FormEvent } from 'react'
import BookMultiSelect from '@/components/survey/BookMultiSelect'
import RangeSlider from '@/components/survey/RangeSlider'
import { usePageTitle } from '@/hooks'
import { useSurveyDemoData } from './useSurveyDemoData'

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
  const [saved, setSaved] = useState(false)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaved(true)
  }

  return (
    <div className="page survey-page award-decor">
      <ShimmerBackground />
      <AwardHero title="Книга года 2026">Отвечай и меняй ответ сколько угодно раз до 10 января 2027</AwardHero>

      <form onSubmit={handleSubmit} className="survey-form">
        <section className="section">
          <h2 className="section-title">Любимые книги года</h2>
          <BookMultiSelect books={books} selectedIds={favoriteIds ?? response.favorite_book_ids} onChange={setFavoriteIds} authorById={authorById} />
        </section>

        <section className="section">
          <h2 className="section-title">Нелюбимые книги года</h2>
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

        <button type="submit" className="survey-submit">Сохранить ответ</button>
        {saved && <p className="survey-saved">Ответ сохранён</p>}
      </form>
    </div>
  )
}
