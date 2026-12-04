import './BooksPage.scss'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { Member } from '@/types'
import { useBooks, useMembers, useAuthors, useMemberVisibility, usePageTitle } from '@/hooks'
import { memberName } from '@/utils'
import FilterBar from '@/components/layout/FilterBar'
import SearchBar from '@/components/layout/SearchBar'
import SearchEmpty from '@/components/layout/SearchEmpty'
import DiscussionLink from '@/components/layout/DiscussionLink'
function formatDate(iso: string) {
  const d = new Date(iso)
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yy = String(d.getFullYear()).slice(-2)
  return `${dd}.${mm}.${yy}`
}

type Filter = 'all' | 'read' | 'to_read' | 'removed'

const STATUS_ORDER: Record<string, number> = { read: 0, to_read: 1, removed: 2 }

export default function BooksPage() {
  usePageTitle('Список книг | Элитный книжный клуб')
  const memberVisibility = useMemberVisibility()
  const { data: books   = [], isSuccess: booksLoaded } = useBooks()
  const { data: members = [] } = useMembers()
  const { data: authors = [] } = useAuthors()
  const [searchParams, setSearchParams] = useSearchParams()
  const filter = (searchParams.get('status') ?? 'all') as Filter
  const [search, setSearch] = useState('')

  const memberById = Object.fromEntries(members.map((u: Member) => [u.id, u])) as Record<number, Member>
  const authorById = Object.fromEntries(authors.map(a => [a.id, a.name])) as Record<number, string>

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
      if (filter === 'all') {
        const so = STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
        if (so !== 0) return so
      }
      const dateA = a.status === 'read' ? (a.elected_at ?? '') : (a.added_at ?? '')
      const dateB = b.status === 'read' ? (b.elected_at ?? '') : (b.added_at ?? '')
      return dateB.localeCompare(dateA)
    })

  const filterLabels: Record<Filter, string> = {
    all: 'Все',
    read: 'Прочитанные',
    to_read: 'Непрочитанные',
    removed: 'Выбывшие',
  }

  // Derived once, rendered twice (table row on desktop, card on mobile — CSS
  // toggles which one is visible) so the two layouts can't drift apart on
  // what data they show.
  const rows = visible.map(book => {
    const m = book.added_by_member_id != null ? memberById[book.added_by_member_id] : null
    const authorNode = book.author_id != null
      ? <Link to={`/authors/${book.author_id}`} className="author-link">{authorById[book.author_id]}</Link>
      : '—'
    const memberNode = book.added_by_member_id === null
      ? '—'
      : memberVisibility === 'visible' && m
        ? memberName(m)
        : <span className="member-blur">Участник</span>
    const addedDateStr = book.added_at ? formatDate(book.added_at) : '—'
    const electedDateStr = book.elected_at ? formatDate(book.elected_at) : '—'
    return { book, authorNode, memberNode, addedDateStr, electedDateStr }
  })

  return (
    <div className="page">
      <h1 className="page-title">Книги</h1>

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Поиск по названию или автору…"
        count={visible.length}
      />

      <FilterBar
        value={filter}
        onChange={f => setSearchParams(f === 'all' ? {} : { status: f })}
        options={(['all', 'read', 'to_read', 'removed'] as Filter[]).map(f => ({
          key: f,
          label: filterLabels[f],
          count: counts[f],
        }))}
      />

      {booksLoaded && visible.length === 0 && (
        <SearchEmpty
          line="Я такой книги не знаю. Может, её ещё никто не предлагал?"
          onReset={search ? () => setSearch('') : undefined}
        />
      )}

      {visible.length > 0 && <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th className="th th--cover" />
              <th className="th">Название</th>
              <th className="th th--author">Автор</th>
              <th className="th th--member">Инициатор</th>
              <th className="th th--date th--right">В списке с</th>
              <th className="th th--date th--right">Выбрана</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ book, authorNode, memberNode, addedDateStr, electedDateStr }) => (
              <tr key={book.id} className="tr">
                <td className="td td--cover">
                  {book.cover_url && <img src={book.cover_url} alt="" className="cover-thumb" />}
                </td>
                <td className="td">
                  <Link to={`/books/${book.id}`} className="book-title">{book.title}</Link>
                  {book.discussion_url && <DiscussionLink url={book.discussion_url} />}
                  {book.status === 'removed' && (
                    <span className="badge">removed</span>
                  )}
                </td>
                <td className="td muted">{authorNode}</td>
                <td className="td muted">{memberNode}</td>
                <td className="td muted td--right">{addedDateStr}</td>
                <td className="td muted td--right">{electedDateStr}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>}

      <div className="book-list-mobile">
        {rows.map(({ book, authorNode, memberNode, addedDateStr, electedDateStr }) => (
          <div key={book.id} className={`book-row-mobile${book.status === 'removed' ? ' book-row-mobile--removed' : ''}`}>
            <Link to={`/books/${book.id}`} className="book-row-mobile-link" aria-label={book.title} />
            {book.cover_url && <img src={book.cover_url} alt="" className="book-row-mobile-cover" />}
            <div className="book-row-mobile-info">
              <div className="book-row-mobile-title">{book.title}</div>
              <div className="book-row-mobile-author">{authorNode}</div>
              <div className="book-row-mobile-line">{memberNode} · {addedDateStr}</div>
              {book.status === 'read' && (
                <div className="book-row-mobile-line">Выбрана · {electedDateStr}</div>
              )}
              {book.status === 'to_read' && (
                <div className="book-row-mobile-line">В списке</div>
              )}
              {book.status === 'removed' && (
                <div className="book-row-mobile-line">Выбыла</div>
              )}
            </div>
            {book.discussion_url && <DiscussionLink url={book.discussion_url} variant="boxed" />}
          </div>
        ))}
      </div>
    </div>
  )
}
