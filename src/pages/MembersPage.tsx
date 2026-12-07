import './AuthorsPage.scss'
import { useState } from 'react'
import { useSort, useBooks, useMembers, useAwardVotes, usePageTitle } from '@/hooks'
import FilterBar from '@/components/layout/FilterBar'
import SearchBar from '@/components/layout/SearchBar'
import SearchEmpty from '@/components/layout/SearchEmpty'
import PeopleList, { type PeopleItem, type PersonRow } from '@/components/people/PeopleList'
import { ShelfLegend } from '@/components/ui/Shelf'
import { SortNote } from '@/components/ui/SortTh'
import { plural, shelfOf, countsOf, isActive, bookOfYearById,
  sortPeople, peopleSortLabel, PEOPLE_SORT, PEOPLE_SORT_DEFAULT } from '@/utils'

type Filter = 'all' | 'read' | 'queue'

export default function MembersPage() {
  usePageTitle('Участники элитного книжного клуба')
  const { data: members = [], isSuccess: loaded } = useMembers()
  const { data: books = [] } = useBooks()
  const { data: awardVotes = [] } = useAwardVotes()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const sort = useSort(PEOPLE_SORT, PEOPLE_SORT_DEFAULT)
  const yearOf = bookOfYearById(awardVotes)

  const rows = members.map(m => {
    const own = books.filter(b => b.added_by_member_id === m.id)
    const c = countsOf(own)
    const row: PersonRow & { queue: number; active: boolean } = {
      id: m.id, href: `/members/${m.id}`,
      // full Telegram name, the @nick on the second line; no name → the nick
      name: m.telegram_fullname?.trim() || m.telegram_username || '—',
      nick: m.telegram_fullname?.trim() && m.telegram_username ? m.telegram_username : undefined,
      shelf: shelfOf(own, yearOf), total: c.total, read: c.read, queue: c.queue,
      awardYears: own.map(b => yearOf[b.id]).filter(Boolean).sort(),
      active: isActive(c),
    }
    return row
  })

  const counts = {
    all: rows.length,
    read: rows.filter(r => r.read > 0).length,
    queue: rows.filter(r => r.queue > 0).length,
  }
  const active = rows.filter(r => r.active).length

  const q = search.trim().toLowerCase()
  const visible = sortPeople(rows
    .filter(r => filter === 'all' || (filter === 'read' ? r.read > 0 : r.queue > 0))
    .filter(r => !q || r.name.toLowerCase().includes(q) || r.nick?.toLowerCase().includes(q)), sort.key, sort.dir)

  // Active first; at the end those with only removed books, then those with none
  const onlyRemoved = visible.filter(r => !r.active && r.total > 0)
  const none = visible.filter(r => r.total === 0)
  const items: PeopleItem[] = [
    ...visible.filter(r => r.active),
    ...(onlyRemoved.length ? [{ group: `Только выбывшие книги · ${onlyRemoved.length}`, note: 'в активных не считаются' }, ...onlyRemoved.map(r => ({ ...r, faded: true }))] : []),
    ...(none.length ? [{ group: `Пока без книг · ${none.length}` }, ...none.map(r => ({ ...r, faded: true }))] : []),
  ]

  return (
    <div className="page">
      <div className="eyebrow eyebrow--amber">{active} {plural(active, ['активный участник', 'активных участника', 'активных участников'])}</div>
      <h1 className="page-title">Участники</h1>

      <div className="people-tools">
        <SearchBar value={search} onChange={setSearch} placeholder="Имя или ник" />
        <FilterBar value={filter} onChange={f => setFilter(f as Filter)} options={[
          { key: 'all', label: 'Все', count: counts.all },
          { key: 'read', label: 'Читали их книги', count: counts.read },
          { key: 'queue', label: 'Есть в очереди', count: counts.queue },
        ]} />
      </div>
      <div className="people-legend">
        <SortNote label={peopleSortLabel(sort.key, sort.dir, 'предложенных книг')} custom={sort.custom} onReset={sort.reset} />
        <ShelfLegend />
      </div>

      {loaded && visible.length === 0 && (
        <SearchEmpty line="Я такого участника не знаю." onReset={search ? () => setSearch('') : undefined} />
      )}
      {visible.length > 0 && <PeopleList items={items} totalLabel="Предложено" sort={sort} />}
    </div>
  )
}
