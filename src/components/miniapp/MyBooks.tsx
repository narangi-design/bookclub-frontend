import './MyBooks.scss'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthors, useBooks, useRemoveMyBook } from '@/hooks'
import { useAuth } from '@/context/useAuth'
import { BOOK_STATUS } from '@/utils'
import type { Book } from '@/types'
import Chip from '@/components/ui/Chip'
import Cover from '@/components/ui/Cover'
import FilterBar from '@/components/layout/FilterBar'
import BottomBar from './BottomBar'
import ConfirmDialog, { RemoveButton } from './ConfirmDialog'
import StoneScreen from './StoneScreen'
import stone from '@/assets/mascot/stone.webp'

const TABS = [
  { key: 'all', label: 'Все' },
  { key: 'to_read', label: 'В очереди' },
  { key: 'read', label: 'Прочитаны' },
  { key: 'removed', label: 'Выбыли' },
] as const

// the queue first (what can still change), then read, then out — newest added first in each
const ORDER: Record<Book['status'], number> = { to_read: 0, read: 1, removed: 2 }

/**
 * «Мои книги»: the books the member nominated, by status, each row opening
 * its page. A book still in the queue has ✕ — after a confirmation it goes
 * out of the queue, as with the bot's /remove, and the bot says so in the chat.
 */
export default function MyBooks() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: books = [], isPending } = useBooks()
  const { data: authors = [] } = useAuthors()
  const [tab, setTab] = useState<string>('all')
  const [removing, setRemoving] = useState<Book | null>(null)
  const [unposted, setUnposted] = useState<string | null>(null) // removed, but the chat wasn't told

  const authorOf = (b: Book) => authors.find(a => a.id === b.author_id)?.name
  const mine = books
    .filter(b => user?.member_id != null && b.added_by_member_id === user.member_id)
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || (b.added_at ?? '').localeCompare(a.added_at ?? ''))

  if (isPending) return null
  if (mine.length === 0) {
    return (
      <StoneScreen image={stone} title="Пока пусто" bottom={<BottomBar main={{ label: 'Добавить книгу', onClick: () => navigate('/app/add') }} />}>
        Предложи книгу — я поставлю её в очередь, и она попадёт в голосования клуба.
      </StoneScreen>
    )
  }

  const count = (key: string) => (key === 'all' ? mine.length : mine.filter(b => b.status === key).length)
  const tabs = TABS.filter(t => t.key === 'all' || count(t.key) > 0).map(t => ({ ...t, count: count(t.key) }))
  const shown = tab === 'all' ? mine : mine.filter(b => b.status === tab)

  return (
    <>
      <div className="miniapp-body mb">
        <div>
          <h1 className="mb-title">Мои книги</h1>
          <p className="mb-sub">Твои предложения клубу</p>
        </div>
        <FilterBar options={tabs} value={tab} onChange={setTab} />
        {unposted && <p className="mb-error">«{unposted}» убрана из очереди, а вот написать об этом в чат не получилось.</p>}
        <div className="mb-list">
          {shown.map(b => {
            const [label, tone] = BOOK_STATUS[b.status]
            return (
              <div key={b.id} className="mb-row">
                <Link to={`/books/${b.id}`} className="mb-row-link" aria-label={b.title} />
                <Cover url={b.cover_url} title={b.title} width={40} faded={b.status === 'removed'} />
                <div className="mb-row-text">
                  <div className="mb-row-title">{b.title}</div>
                  {authorOf(b) && <div className="mb-muted">{authorOf(b)}</div>}
                  <div className="mb-row-chip"><Chip tone={tone} size="sm">{label}</Chip></div>
                </div>
                {b.status === 'to_read'
                  ? <RemoveButton label={`Убрать «${b.title}» из очереди`} onClick={() => setRemoving(b)} />
                  : <span className="cd-remove-gap" />}
              </div>
            )
          })}
        </div>
      </div>
      {removing && <ConfirmRemove book={removing} onClose={() => setRemoving(null)}
        onRemoved={posted => { setUnposted(posted ? null : removing.title); setRemoving(null) }} />}
    </>
  )
}

function ConfirmRemove({ book, onClose, onRemoved }: { book: Book; onClose: () => void; onRemoved: (posted: boolean) => void }) {
  const remove = useRemoveMyBook()
  return (
    <ConfirmDialog
      title={`Убрать «${book.title}» из очереди?`}
      aside={<Cover url={book.cover_url} title={book.title} width={48} />}
      note="Бот напишет об этом в чате клуба — как после /remove."
      error={remove.isError ? remove.error.message || 'Не получилось убрать книгу' : null}
      pending={remove.isPending}
      confirm={['Убрать', 'Убираю…']}
      cancel="Оставить"
      onConfirm={() => remove.mutate(book.id, { onSuccess: r => onRemoved(r.posted) })}
      onClose={onClose}
    >
      Книга перестанет попадать в голосования. Передумаешь — добавь её снова: история и обложка сохранятся.
    </ConfirmDialog>
  )
}
