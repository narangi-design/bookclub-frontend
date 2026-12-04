import './SurveyPage.scss'
import ShimmerBackground from '@/components/survey/ShimmerBackground'
import { AwardHero } from '@/components/survey/AwardDecor'
import { useState } from 'react'
import BookSingleSelect from '@/components/survey/BookSingleSelect'
import TiebreakPanel from '@/components/survey/TiebreakPanel'
import { usePageTitle, useSaveStatus } from '@/hooks'
import { SurveyReadOnly } from './SurveyPage'
import { useSurveyDemoData } from './useSurveyDemoData'

// Static mock of the "round 1 closed, tiebreak active" state — the real
// live version of this only exists for the few days an actual tie is being
// resolved, so this fake snapshot is what design review actually works
// against day to day. No live hooks/mutations.
export default function SurveyDemoTiebreakPage() {
  usePageTitle('Книга года (демо: тай-брейк)')
  const { books, authorById, response, tiebreak } = useSurveyDemoData()
  // undefined = untouched, show the mock pick (the first tiebreak book)
  const [selected, setSelected] = useState<number | null | undefined>(undefined)
  const save = useSaveStatus('saved')

  const tiebreakBooks = books.filter(b => tiebreak.candidate_book_ids.includes(b.id))

  return (
    <div className="page survey-page award-decor">
      <ShimmerBackground />
      <AwardHero title="Книга года 2026" />

      <TiebreakPanel deadline={tiebreak.deadline} bookCount={tiebreakBooks.length} status={save.status}>
        <BookSingleSelect books={tiebreakBooks} selectedId={selected === undefined ? tiebreak.candidate_book_ids[0] : selected} onChange={id => { setSelected(id); save.run(Promise.resolve()) }} authorById={authorById} />
      </TiebreakPanel>

      <SurveyReadOnly candidates={books} authorById={authorById} response={response} />
    </div>
  )
}
