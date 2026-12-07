import './BooksPage.scss'
import '@/components/ui/DataTable.scss'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { Member } from '@/types'
import { useSort, useBooks, useMembers, useAuthors, useAwardVotes, useMemberVisibility, usePageTitle } from '@/hooks'
import { memberName, formatDate, formatTableDate, bookOfYearById, plural, sortCompare, type SortDir } from '@/utils'
import FilterBar from '@/components/layout/FilterBar'
import SearchBar from '@/components/layout/SearchBar'
import SearchEmpty from '@/components/layout/SearchEmpty'
import Cover from '@/components/ui/Cover'
import Chip from '@/components/ui/Chip'
import Hatch from '@/components/ui/Hatch'
import SortTh, { SortNote } from '@/components/ui/SortTh'
import RecButton from '@/components/ui/RecButton'

type Filter = 'all' | 'read' | 'to_read' | 'removed'

const STATUS_ORDER: Record<string, number> = { read: 0, to_read: 1, removed: 2 }

type SortKey = 'title' | 'author' | 'who' | 'added' | 'elected'

/** first-click direction: names A→Я, dates newest first */
const SORT_NATURAL: Record<SortKey, SortDir> = { title: 'asc', author: 'asc', who: 'asc', added: 'desc', elected: 'desc' }
const GUEST_SORT = Object.fromEntries(
  Object.entries(SORT_NATURAL).filter(([k]) => k !== 'who')) as Record<SortKey, SortDir>
/** default: read (newest pick first), then the queue and removed (newest added first) —
 *  shown on the «Выбрана» header */
const SORT_DEFAULT = { key: 'elected', dir: 'desc' } as { key: SortKey; dir: SortDir }

const SORT_LABELS: Record<SortKey, [string, string]> = {
  title: ['по названию, от А до Я', 'по названию, от Я до А'],
  author: ['по автору, от А до Я', 'по автору, от Я до А'],
  who: ['по тому, кто предложил, от А до Я', 'по тому, кто предложил, от Я до А'],
  added: ['по дате в списке, сначала старые', 'по дате в списке, сначала новые'],
  elected: ['по дате выбора, сначала старые', 'по дате выбора, сначала новые'],
}

const FILTER_LABELS: Record<Filter, string> = {
  all: 'Все',
  read: 'Прочитаны',
  to_read: 'В очереди',
  removed: 'Выбыли',
}

export default function BooksPage() {
  usePageTitle('Список книг | Элитный книжный клуб')
  const memberVisibility = useMemberVisibility()
  const { data: books   = [], isSuccess: booksLoaded } = useBooks()
  const { data: members = [] } = useMembers()
  const { data: authors = [] } = useAuthors()
  const { data: awardVotes = [] } = useAwardVotes()
  const [searchParams, setSearchParams] = useSearchParams()
  const filter = (searchParams.get('status') ?? 'all') as Filter
  const [search, setSearch] = useState('')
  // guests see names hatched — sorting by them would give the names away
  const sort = useSort<SortKey>(memberVisibility === 'visible' ? SORT_NATURAL : GUEST_SORT, SORT_DEFAULT)

  const memberById = Object.fromEntries(members.map((u: Member) => [u.id, u])) as Record<number, Member>
  const authorById = Object.fromEntries(authors.map(a => [a.id, a.name])) as Record<number, string>
  const yearOf = bookOfYearById(awardVotes)

  const counts = {
    all: books.length,
    read: books.filter(b => b.status === 'read').length,
    to_read: books.filter(b => b.status === 'to_read').length,
    removed: books.filter(b => b.status === 'removed').length,
  }

  const q = search.trim().toLowerCase()

  const visible = [...(filter === 'all' ? books : books.filter(b => b.status === filter))]
    .filter(b => !q
      || b.title.toLowerCase().includes(q)
      || (b.author_id != null && authorById[b.author_id]?.toLowerCase().includes(q))
    )
    .sort((a, b) => {
      if (sort.custom) {
        const value = (x: typeof a) => ({
          title: x.title,
          author: x.author_id != null ? authorById[x.author_id] : null,
          who: x.added_by_member_id != null && memberById[x.added_by_member_id] ? memberName(memberById[x.added_by_member_id]) : null,
          added: x.added_at,
          elected: x.elected_at,
        })[sort.key]
        return sortCompare(value(a), value(b), sort.dir) || a.title.localeCompare(b.title, 'ru')
      }
      if (filter === 'all') {
        const so = STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
        if (so !== 0) return so
      }
      const dateA = a.status === 'read' ? (a.elected_at ?? '') : (a.added_at ?? '')
      const dateB = b.status === 'read' ? (b.elected_at ?? '') : (b.added_at ?? '')
      return dateB.localeCompare(dateA)
    })

  // Derived once, rendered twice (table row on desktop, list row on the
  // phone — CSS toggles which one is visible) so the two can't drift apart.
  const rows = visible.map(book => {
    const m = book.added_by_member_id != null ? memberById[book.added_by_member_id] : null
    const hasMember = book.added_by_member_id !== null
    const memberNode = !hasMember
      ? null
      : memberVisibility === 'visible' && m
        ? memberName(m)
        : <Hatch width={70} seed={book.id} />
    const removed = book.status === 'removed'
    const year = yearOf[book.id]
    return { book, m, hasMember, memberNode, removed, year, author: book.author_id != null ? authorById[book.author_id] : null }
  })

  const statusText = (status: string) => status === 'removed' ? 'выбыла' : 'в очереди'

  return (
    <div className="page">
      <div className="eyebrow eyebrow--amber">
        {counts.all} {plural(counts.all, ['книга', 'книги', 'книг'])} · {counts.read} прочитано · {counts.to_read} в очереди
      </div>
      <h1 className="page-title">Книги</h1>

      <div className="bl-tools">
        <SearchBar value={search} onChange={setSearch} placeholder="Название или автор" />
        <FilterBar
          value={filter}
          onChange={f => setSearchParams(prev => {
            const next = new URLSearchParams(prev)
            if (f === 'all') next.delete('status'); else next.set('status', f)
            return next
          })}
          options={(['all', 'read', 'to_read', 'removed'] as Filter[]).map(f => ({
            key: f, label: FILTER_LABELS[f], count: counts[f],
          }))}
        />
      </div>

      {booksLoaded && visible.length === 0 && (
        <SearchEmpty
          line="Я такой книги не знаю. Может, её ещё никто не предлагал?"
          onReset={search ? () => setSearch('') : undefined}
        />
      )}

      {visible.length > 0 && (
        <SortNote
          label={sort.custom ? SORT_LABELS[sort.key][sort.dir === 'asc' ? 0 : 1] : 'сначала прочитанные, новые выше'}
          custom={sort.custom} onReset={sort.reset}
        />
      )}

      {visible.length > 0 && (
        <div className="dtable bl-table" style={{ '--cols': '40px minmax(0, 1fr) 200px 120px 100px 100px 32px' } as React.CSSProperties}>
          <div className="dtable-head">
            <span />
            <span><SortTh k="title" sort={sort}>Название</SortTh></span>
            <span><SortTh k="author" sort={sort}>Автор</SortTh></span>
            <span>{memberVisibility === 'visible'
              ? <SortTh k="who" sort={sort}>Предложил</SortTh>
              : <span className="dtable-th">Предложил</span>}</span>
            <span><SortTh k="added" sort={sort}>В списке с</SortTh></span>
            <span><SortTh k="elected" sort={sort}>Выбрана</SortTh></span>
            <span />
          </div>
          {rows.map(({ book, memberNode, removed, year, author }) => (
            <div key={book.id} className={`dtable-row dtable-row--link${removed ? ' dtable-row--faded' : ''}`}>
              <Link to={`/books/${book.id}`} className="dtable-link" aria-label={book.title} />
              <span className="dtable-lift"><Cover url={book.cover_url} title={book.title} width={36} faded={removed} /></span>
              <span className={`dtable-title bl-title${removed ? ' dtable-title--faded' : ''}`}>
                {book.title}
                {year && <Chip tone="gold">Книга года {year}</Chip>}
              </span>
              <span className="dtable-muted">
                {author && <Link to={`/authors/${book.author_id}`} className="dtable-raise bl-author">{author}</Link>}
              </span>
              <span className="dtable-muted">{memberNode}</span>
              <span className="dtable-date">{book.added_at ? formatTableDate(book.added_at) : ''}</span>
              <span className={`dtable-date${book.elected_at ? ' dtable-date--ink' : ''}`}>
                {book.elected_at ? formatTableDate(book.elected_at) : statusText(book.status)}
              </span>
              <span>{book.discussion_url && <RecButton url={book.discussion_url} variant="square" />}</span>
            </div>
          ))}
        </div>
      )}

      <div className="bl-list">
        {rows.map(({ book, hasMember, memberNode, removed, year, author }) => (
          <div key={book.id} className={`bl-item${removed ? ' bl-item--faded' : ''}`}>
            <Link to={`/books/${book.id}`} className="dtable-link" aria-label={book.title} />
            <Cover url={book.cover_url} title={book.title} width={52} faded={removed} className="bl-item-cover" />
            <div className="bl-item-info">
              <div className={`bl-item-title${removed ? ' dtable-title--faded' : ''}`}>{book.title}</div>
              {author && <div className="bl-item-author">{author}</div>}
              <div className="bl-item-line">
                {book.elected_at ? `выбрана ${formatDate(book.elected_at)}` : statusText(book.status)}
                {hasMember && <> · <span className="bl-item-who">от {memberNode}</span></>}
              </div>
              {year && <div className="bl-item-chip"><Chip tone="gold" size="sm">Книга года {year}</Chip></div>}
            </div>
            {book.discussion_url ? <RecButton url={book.discussion_url} variant="square" /> : <span className="bl-item-spacer" />}
          </div>
        ))}
      </div>
    </div>
  )
}
