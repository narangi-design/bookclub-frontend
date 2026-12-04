import './AuthorsPage.scss'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useBooks, useAuthors, useAwardVotes, usePageTitle } from '@/hooks'
import FilterBar from '@/components/layout/FilterBar'
import SearchBar from '@/components/layout/SearchBar'
import SearchEmpty from '@/components/layout/SearchEmpty'
import { plural } from '@/utils'

type Filter = 'all' | 'read' | 'unread'

export default function AuthorsPage() {
  usePageTitle('Авторы | Элитный книжный клуб')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const { data: books = [] } = useBooks()
  const { data: authors = [], isSuccess: authorsLoaded } = useAuthors()
  const { data: awardVotes = [] } = useAwardVotes()

  const authorStats = authors.map(author => {
    const authorBooks = books.filter(b => b.author_id === author.id)
    const readCount = authorBooks.filter(b => b.status === 'read').length
    const awardWins = awardVotes.filter(v => v.is_winner && authorBooks.some(b => b.id === v.book_id))
    return { author, total: authorBooks.length, readCount, awardYears: awardWins.map(v => v.year) }
  })

  const withBooks = authorStats.filter(s => s.total > 0)

  const byFilter = withBooks.filter(s => {
    if (filter === 'read') return s.readCount > 0
    if (filter === 'unread') return s.readCount === 0
    return true
  })

  const filtered = search.trim()
    ? byFilter.filter(s => s.author.name.toLowerCase().includes(search.trim().toLowerCase()))
    : byFilter

  const sorted = [...filtered].sort((a, b) => b.total - a.total || a.author.name.localeCompare(b.author.name, 'ru'))

  const counts = {
    all: withBooks.length,
    read: withBooks.filter(s => s.readCount > 0).length,
    unread: withBooks.filter(s => s.readCount === 0).length,
  }

  return (
    <div className="page">
      <h1 className="page-title">Авторы</h1>

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Поиск по имени…"
        count={sorted.length}
      />

      <FilterBar
        value={filter}
        onChange={f => setFilter(f as Filter)}
        options={[
          { key: 'all', label: 'Все', count: counts.all },
          { key: 'read', label: 'Читали', count: counts.read },
          { key: 'unread', label: 'Пока не читали', count: counts.unread },
        ]}
      />

      {authorsLoaded && sorted.length === 0 && (
        <SearchEmpty
          line="Я такого автора не знаю. Может, его ещё никто не предлагал?"
          onReset={search ? () => setSearch('') : undefined}
        />
      )}

      <div className="aup-list">
        {sorted.map(({ author, total, readCount, awardYears }) => (
          <Link key={author.id} to={`/authors/${author.id}`} className="aup-item">
            <div className="aup-name">{author.name}</div>
            <div className="aup-meta">
              {awardYears.length > 0 && (
                <span className="aup-award">★ {awardYears.join(', ')}</span>
              )}
              <span className="aup-books">{total} {plural(total, ['книга', 'книги', 'книг'])}</span>
              {readCount > 0 && (
                <span className="aup-read">{readCount} прочитано</span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
