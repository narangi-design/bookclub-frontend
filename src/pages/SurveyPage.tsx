import './SurveyPage.scss'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { Book, SurveyResponse, Tiebreak } from '@/types'
import { useAuth } from '@/context/AuthContext'
import {
  usePageTitle, useAuthors, useAwardEvents,
  useSurveyMeta, useSurveyCandidates, useSurveyResponse, useSubmitSurveyResponse,
  useTiebreak, useTiebreakVote, useSubmitTiebreakVote, useSaveStatus,
} from '@/hooks'
import BookMultiSelect from '@/components/survey/BookMultiSelect'
import BookSingleSelect from '@/components/survey/BookSingleSelect'
import RangeSlider from '@/components/survey/RangeSlider'
import TiebreakPanel from '@/components/survey/TiebreakPanel'
import SavedNote, { SaveStatusNote } from '@/components/layout/SavedNote'
import { formatLongDate } from '@/utils'

interface TiebreakBlockProps {
  tiebreak: Tiebreak
  candidates: Book[]
  authorById: Record<number, string>
}

// Only mounts the actual voting UI once the current vote has loaded, so its
// local `selected` state can be initialized straight from that value via
// useState's lazy initializer — no effect needed to sync it in afterwards.
function TiebreakBlock({ tiebreak, candidates, authorById }: TiebreakBlockProps) {
  const { data: vote } = useTiebreakVote()
  if (vote === undefined) return null
  return <TiebreakVoteForm tiebreak={tiebreak} candidates={candidates} authorById={authorById} initialBookId={vote.book_id} />
}

function TiebreakVoteForm({ tiebreak, candidates, authorById, initialBookId }: TiebreakBlockProps & { initialBookId: number | null }) {
  const submit = useSubmitTiebreakVote()
  const [selected, setSelected] = useState<number | null>(initialBookId)
  const save = useSaveStatus(initialBookId !== null ? 'saved' : 'idle')

  const books = candidates.filter(b => tiebreak.candidate_book_ids.includes(b.id))

  return (
    <TiebreakPanel
      deadline={tiebreak.deadline}
      bookCount={books.length}
      status={save.status}
    >
      <BookSingleSelect
        books={books}
        selectedId={selected}
        onChange={id => { setSelected(id); save.run(submit.mutateAsync(id)) }}
        authorById={authorById}
      />
    </TiebreakPanel>
  )
}

interface SurveyFormProps {
  candidates: Book[]
  authorById: Record<number, string>
  candidateCount: number
  deadline: string
  initial: SurveyResponse
  /** When the member last saved an answer — the live value, so it updates after a save */
  savedAt: string | null
}

/** "You've already answered" when there's a saved answer, else the invitation */
export function SurveyAnsweredNote({ savedAt, deadline }: { savedAt: string | null; deadline: string }) {
  return savedAt ? (
    <SavedNote className="survey-answered">
      Твой ответ сохранён {formatLongDate(savedAt)}. Можно поменять его до {formatLongDate(deadline)}.
    </SavedNote>
  ) : (
    <p className="survey-hero-text">Отвечай и меняй ответ сколько угодно раз до {formatLongDate(deadline)}.</p>
  )
}

function SurveyForm({ candidates, authorById, candidateCount, deadline, initial, savedAt }: SurveyFormProps) {
  const submitResponse = useSubmitSurveyResponse()
  const save = useSaveStatus()
  const [favoriteIds, setFavoriteIds] = useState<number[]>(initial.favorite_book_ids)
  const [leastFavoriteIds, setLeastFavoriteIds] = useState<number[]>(initial.least_favorite_book_ids)
  const [booksReadCount, setBooksReadCount] = useState<number | null>(initial.books_read_count)
  const [openText, setOpenText] = useState(initial.open_text ?? '')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    save.run(submitResponse.mutateAsync({
      favorite_book_ids: favoriteIds,
      least_favorite_book_ids: leastFavoriteIds,
      books_read_count: booksReadCount,
      open_text: openText.trim() || null,
    }))
  }

  return (
    <>
      <div className="section">
        <SurveyAnsweredNote savedAt={savedAt} deadline={deadline} />
      </div>

      <form onSubmit={handleSubmit} className="survey-form">
        <section className="section">
          <h2 className="section-title">Любимые книги года</h2>
          <p className="survey-hint">Выбирай все книги, которые запали тебе в душу в этом году</p>
          <BookMultiSelect books={candidates} selectedIds={favoriteIds} onChange={setFavoriteIds} authorById={authorById} />
        </section>

        <section className="section">
          <h2 className="section-title">Нелюбимые книги года</h2>
          <p className="survey-hint">Жми на все книги, которые неплохо было бы никогда не читать</p>
          <BookMultiSelect books={candidates} selectedIds={leastFavoriteIds} onChange={setLeastFavoriteIds} authorById={authorById} />
        </section>

        <section className="section">
          <RangeSlider
            label="Сколько книг вы прочитали в этом году?"
            max={candidateCount}
            value={booksReadCount}
            onChange={setBooksReadCount}
          />
        </section>

        <section className="section">
          <h2 className="section-title">Открытое обращение</h2>
          <textarea
            className="survey-textarea"
            value={openText}
            onChange={e => setOpenText(e.target.value)}
            placeholder="Необязательно — что угодно клубу и модераторам"
            rows={4}
          />
        </section>

        <div className="survey-actions">
          <button type="submit" className="survey-submit" disabled={save.status === 'saving'}>Сохранить ответ</button>
          <SaveStatusNote status={save.status} saved="Ответ сохранён" error="Не удалось сохранить — попробуй ещё раз" />
        </div>
      </form>
    </>
  )
}

export function SurveyReadOnly({ candidates, authorById, response }: { candidates: Book[]; authorById: Record<number, string>; response: SurveyResponse }) {
  const hasAnyResponse = response.favorite_book_ids.length > 0
    || response.least_favorite_book_ids.length > 0
    || response.books_read_count != null
    || !!response.open_text

  if (!hasAnyResponse) {
    return <p>Похоже, ты не успел(а) ответить до дедлайна.</p>
  }

  return (
    <>
      <h2 className="section-title survey-answers-title">Твои ответы</h2>

      <section className="section">
        <h3 className="subsection-title">Любимые книги года</h3>
        <BookMultiSelect
          books={candidates.filter(b => response.favorite_book_ids.includes(b.id))}
          selectedIds={response.favorite_book_ids}
          onChange={() => {}}
          authorById={authorById}
          disabled
        />
      </section>

      <section className="section">
        <h3 className="subsection-title">Нелюбимые книги года</h3>
        <BookMultiSelect
          books={candidates.filter(b => response.least_favorite_book_ids.includes(b.id))}
          selectedIds={response.least_favorite_book_ids}
          onChange={() => {}}
          authorById={authorById}
          disabled
        />
      </section>

      {response.books_read_count != null && (
        <section className="section">
          <h3 className="subsection-title">Сколько книг вы прочитали в этом году?</h3>
          <p>{response.books_read_count}</p>
        </section>
      )}

      {response.open_text && (
        <section className="section">
          <h3 className="subsection-title">Твоё послание</h3>
          <p className="survey-readonly-text">«{response.open_text}»</p>
        </section>
      )}
    </>
  )
}

export default function SurveyPage() {
  usePageTitle('Книга года')
  const { user } = useAuth()
  const { data: meta } = useSurveyMeta()
  const { data: candidates = [] } = useSurveyCandidates()
  const { data: authors = [] } = useAuthors()
  const { data: response } = useSurveyResponse()
  const { data: tiebreak } = useTiebreak()
  const { data: awardEvents = [] } = useAwardEvents()

  const authorById = Object.fromEntries(authors.map(a => [a.id, a.name]))

  if (user && !user.member_id) {
    return (
      <div className="page survey-page">
        <h1 className="page-title">Книга года</h1>
        <p>Опрос доступен только участникам клуба.</p>
      </div>
    )
  }

  if (!meta) return null

  // The "Книга года" second round, while it's still running
  const openTiebreak = tiebreak && !tiebreak.resolved ? tiebreak : null
  const resultsReady = awardEvents.some(e => e.year === meta.year) && !openTiebreak

  return (
    <div className="page survey-page">
      <div className="survey-hero">
        <span className="survey-hero-eyebrow">Ежегодная премия</span>
        <h1 className="page-title">Книга года {meta.year}</h1>
        {meta.is_closed && <p className="survey-hero-text">Приём ответов закрыт.</p>}
      </div>

      {openTiebreak && <TiebreakBlock tiebreak={openTiebreak} candidates={candidates} authorById={authorById} />}

      {/* Round 1 stays editable only while it's genuinely still open — once any
          tiebreak exists for the year, round 1 is over regardless of what
          meta.is_closed (a pure deadline check) says, since a tiebreak only
          ever gets created by finalizing round 1. */}
      {!meta.is_closed && !openTiebreak && response !== undefined && (
        <SurveyForm candidates={candidates} authorById={authorById} candidateCount={meta.candidate_count} deadline={meta.deadline} initial={response} savedAt={response.updated_at ?? null} />
      )}

      {(meta.is_closed || openTiebreak) && response !== undefined && (
        <>
          <SurveyReadOnly candidates={candidates} authorById={authorById} response={response} />

          {resultsReady && (
            <p className="survey-results-link">
              <Link to="/survey/results" className="survey-submit">Смотреть итоги →</Link>
            </p>
          )}

          <section className="section">
            <h2 className="section-title">Все книги {meta.year} года</h2>
            <BookMultiSelect books={candidates} selectedIds={[]} onChange={() => {}} authorById={authorById} disabled />
          </section>
        </>
      )}
    </div>
  )
}
