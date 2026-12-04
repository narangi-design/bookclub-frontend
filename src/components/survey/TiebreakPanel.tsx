import './TiebreakPanel.scss'
import { SaveStatusNote } from '@/components/layout/SavedNote'
import type { SaveStatus } from '@/hooks'
import type { ReactNode } from 'react'
import { plural } from '@/utils'
const COUNT_WORD: Record<number, string> = { 2: 'Две книги', 3: 'Три книги', 4: 'Четыре книги' }

interface Props {
  deadline: string
  bookCount: number
  /** The book picker */
  children: ReactNode
  /** The vote's save feedback under the books */
  status: SaveStatus
}

/**
 * The runoff announcement: centered heading in a thin gold engraved frame
 * (variant B on the design canvas), the tied books centered under it.
 */
export default function TiebreakPanel({ deadline, bookCount, children, status }: Props) {
  const until = new Date(deadline).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
  const books = COUNT_WORD[bookCount] ?? `${bookCount} ${plural(bookCount, ['книга', 'книги', 'книг'])}`

  return (
    <section className="section tiebreak-panel">
      <div className="tiebreak-panel-inner">
        <header className="tiebreak-panel-head">
          <span className="tiebreak-panel-eyebrow">Ничья</span>
          <h2 className="tiebreak-panel-title">Второй тур</h2>
          <p className="tiebreak-panel-note">{books} набрали поровну. Выбери одну — голосуем до {until}</p>
        </header>
        {children}
        <SaveStatusNote
          className="tiebreak-panel-saved"
          status={status}
          saved={`Голос сохранён — можно передумать до ${until}`}
          error="Не удалось сохранить голос — попробуй ещё раз"
        />
      </div>
    </section>
  )
}
