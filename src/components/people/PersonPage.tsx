import './PersonPage.scss'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Book } from '@/types'
import type { Spine } from '@/utils'
import { formatDate } from '@/utils'
import FilterBar from '@/components/layout/FilterBar'
import BookTile from '@/components/ui/BookTile'
import Icon from '@/components/ui/Icon'
import Monogram from '@/components/ui/Monogram'
import Shelf, { ShelfLegend } from '@/components/ui/Shelf'

type Section = 'read' | 'to_read' | 'removed'
type Filter = 'all' | Section

interface Props {
  back: { to: string; label: string }
  name: string
  /** green line under the name — a member's @nick */
  sub?: string
  eyebrow: string
  shelf: Spine[]
  books: Book[]
  authorOf: (b: Book) => string | null
  whoOf: (b: Book) => ReactNode | undefined
  yearOf: Record<number, number>
  /** authors have few books: «Прочитаны» and «В очереди» side by side */
  columns?: boolean
  children?: ReactNode
}

const TITLES: Record<Section, string> = { read: 'Прочитаны', to_read: 'В очереди', removed: 'Выбыли' }

function dateLine(b: Book): string {
  if (b.status === 'read' && b.elected_at) return `выбрана ${formatDate(b.elected_at)}`
  if (b.status === 'removed') return b.added_at ? `выбыла, добавлена ${formatDate(b.added_at)}` : 'выбыла'
  return b.added_at ? `в очереди с ${formatDate(b.added_at)}` : 'в очереди'
}

/** An author's or a member's page: one layout for both. */
export default function PersonPage({ back, name, sub, eyebrow, shelf, books, authorOf, whoOf, yearOf, columns, children }: Props) {
  const [filter, setFilter] = useState<Filter>('all')

  const by = (s: Section) => books
    .filter(b => b.status === s)
    .sort((a, b) => s === 'read'
      ? (b.elected_at ?? '').localeCompare(a.elected_at ?? '')
      : (b.added_at ?? '').localeCompare(a.added_at ?? ''))
  const groups: Record<Section, Book[]> = { read: by('read'), to_read: by('to_read'), removed: by('removed') }

  const section = (s: Section, quiet = false) => groups[s].length > 0 && (filter === 'all' || filter === s) && (
    <section key={s} className={`pp-section${quiet ? ' pp-section--quiet' : ''}`}>
      <h2 className="pp-section-title">
        {TITLES[s]}<span className="pp-count">{groups[s].length}</span>
        {quiet && <span className="pp-note">из очереди без прочтения</span>}
      </h2>
      <div className="pp-tiles">
        {groups[s].map(b => (
          <BookTile key={b.id} book={b} author={authorOf(b)} dateLine={dateLine(b)} who={whoOf(b)} year={yearOf[b.id]} />
        ))}
      </div>
    </section>
  )

  return (
    <div className="page">
      <Link to={back.to} className="pp-back"><Icon name="back" size={16} />{back.label}</Link>

      <div className="pp-head">
        <Monogram name={name} size={88} />
        <div className="pp-head-info">
          <div className="eyebrow eyebrow--amber">{eyebrow}</div>
          <h1 className="pp-name">{name}</h1>
          {sub && <div className="pp-sub">{sub}</div>}
          <div className="pp-shelf">
            <Shelf spines={shelf} size="lg" cap={60} />
            <ShelfLegend />
          </div>
        </div>
      </div>
      <div className="pp-shelf-phone"><Shelf spines={shelf} size="md" cap={34} /></div>

      <div className="pp-tabs">
        <FilterBar value={filter} onChange={f => setFilter(f as Filter)} options={[
          { key: 'all', label: 'Все', count: books.length },
          { key: 'read', label: 'Прочитаны', count: groups.read.length },
          { key: 'to_read', label: 'В очереди', count: groups.to_read.length },
          { key: 'removed', label: 'Выбыли', count: groups.removed.length },
        ]} />
      </div>

      {columns ? (
        <>
          <div className="pp-columns">{section('read')}{section('to_read')}</div>
          {groups.removed.length > 0 && (filter === 'all' || filter === 'removed') && <div className="pp-gone">{section('removed', true)}</div>}
        </>
      ) : (
        <>{section('read')}{section('to_read')}{section('removed')}</>
      )}

      {children}
    </div>
  )
}
