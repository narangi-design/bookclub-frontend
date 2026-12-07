import './AuthorsPage.scss'
import { useState } from 'react'
import { useSort, useBooks, useAuthors, useAwardVotes, usePageTitle } from '@/hooks'
import FilterBar from '@/components/layout/FilterBar'
import SearchBar from '@/components/layout/SearchBar'
import SearchEmpty from '@/components/layout/SearchEmpty'
import PeopleList, { type PersonRow } from '@/components/people/PeopleList'
import { ShelfLegend } from '@/components/ui/Shelf'
import { SortNote } from '@/components/ui/SortTh'
import { plural, shelfOf, countsOf, bookOfYearById,
  sortPeople, peopleSortLabel, PEOPLE_SORT, PEOPLE_SORT_DEFAULT } from '@/utils'

type Filter = 'all' | 'read' | 'unread'

export default function AuthorsPage() {
  usePageTitle('Авторы | Элитный книжный клуб')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const sort = useSort(PEOPLE_SORT, PEOPLE_SORT_DEFAULT)

  const { data: books = [] } = useBooks()
  const { data: authors = [], isSuccess: authorsLoaded } = useAuthors()
  const { data: awardVotes = [] } = useAwardVotes()
  const yearOf = bookOfYearById(awardVotes)

  const rows: PersonRow[] = authors.map(author => {
    const own = books.filter(b => b.author_id === author.id)
    const c = countsOf(own)
    return {
      id: author.id, href: `/authors/${author.id}`, name: author.name,
      shelf: shelfOf(own, yearOf), total: c.total, read: c.read,
      awardYears: own.map(b => yearOf[b.id]).filter(Boolean).sort(),
    }
  }).filter(r => r.total > 0)

  const counts = {
    all: rows.length,
    read: rows.filter(r => r.read > 0).length,
    unread: rows.filter(r => r.read === 0).length,
  }

  const q = search.trim().toLowerCase()
  const visible = sortPeople(rows
    .filter(r => filter === 'all' || (filter === 'read' ? r.read > 0 : r.read === 0))
    .filter(r => !q || r.name.toLowerCase().includes(q)), sort.key, sort.dir)

  return (
    <div className="page">
      <div className="eyebrow eyebrow--amber">
        {counts.all} {plural(counts.all, ['автор', 'автора', 'авторов'])} · {counts.read} из них читали
      </div>
      <h1 className="page-title">Авторы</h1>

      <div className="people-tools">
        <SearchBar value={search} onChange={setSearch} placeholder="Имя автора" />
        <FilterBar value={filter} onChange={f => setFilter(f as Filter)} options={[
          { key: 'all', label: 'Все', count: counts.all },
          { key: 'read', label: 'Читали', count: counts.read },
          { key: 'unread', label: 'Пока не читали', count: counts.unread },
        ]} />
      </div>
      <div className="people-legend">
        <SortNote label={peopleSortLabel(sort.key, sort.dir, 'книг')} custom={sort.custom} onReset={sort.reset} />
        <ShelfLegend />
      </div>

      {authorsLoaded && visible.length === 0 && (
        <SearchEmpty
          line="Я такого автора не знаю. Может, его ещё никто не предлагал?"
          onReset={search ? () => setSearch('') : undefined}
        />
      )}
      {visible.length > 0 && <PeopleList items={visible} totalLabel="Книг" sort={sort} />}
    </div>
  )
}
