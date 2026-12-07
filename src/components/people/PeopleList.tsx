import './PeopleList.scss'
import '@/components/ui/DataTable.scss'
import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import type { Spine } from '@/utils'
import { plural, type PeopleSortKey } from '@/utils'
import Chip from '@/components/ui/Chip'
import SortTh from '@/components/ui/SortTh'
import type { SortState } from '@/hooks'
import Monogram from '@/components/ui/Monogram'
import Shelf from '@/components/ui/Shelf'

export interface PersonRow {
  id: number
  href: string
  name: string
  /** second line under the name — a member's @nick */
  nick?: string
  shelf: Spine[]
  total: number
  read: number
  awardYears: number[]
  faded?: boolean
}

export type PeopleItem = PersonRow | { group: string; note?: string }

interface Props {
  items: PeopleItem[]
  /** header of the books column: «Книг» for authors, «Предложено» for members */
  totalLabel: string
  sort: SortState<PeopleSortKey>
}

const SHELF_CAP = 56

/** The shelf column fits the longest shelf on the page (a spine is ~8px in
 *  the `sm` size, plus the leaning last book; «+N» past the cap), never
 *  narrower than its «Полка» header — so the names get the free width. */
function shelfWidth(items: PeopleItem[]): number {
  const most = Math.max(0, ...items.map(it => 'group' in it ? 0 : it.shelf.length))
  return Math.max(72, Math.min(most, SHELF_CAP) * 8 + 16 + (most > SHELF_CAP ? 36 : 0))
}

/** Authors and members are the same list: people with books in the club.
 *  Monogram, name, the shelf (a spine per book) and two numbers. */
export default function PeopleList({ items, totalLabel, sort }: Props) {
  return (
    <>
      <div className="dtable pl-table" style={{ '--cols': `36px minmax(0, 1fr) 96px 110px ${shelfWidth(items)}px` } as React.CSSProperties}>
        <div className="dtable-head">
          <span />
          <span><SortTh k="name" sort={sort}>Имя</SortTh></span>
          <span><SortTh k="total" sort={sort}>{totalLabel}</SortTh></span>
          <span><SortTh k="read" sort={sort}>Прочитаны</SortTh></span>
          <span className="dtable-th">Полка</span>
        </div>
        {items.map((it, k) => 'group' in it
          ? <div key={`g${k}`} className="pl-group"><span>{it.group}</span>{it.note && <em>{it.note}</em>}</div>
          : (
            <div key={it.id} className={`dtable-row dtable-row--link${it.faded ? ' pl-row--faded' : ''}`}>
              <Link to={it.href} className="dtable-link" aria-label={it.name} />
              <Monogram name={it.name} />
              <span className="pl-name">
                <span className="dtable-title pl-title">
                  <span className="pl-title-text">{it.name}</span>
                  {it.awardYears.length > 0 && <Chip tone="gold">Книга года {it.awardYears.join(', ')}</Chip>}
                </span>
                {it.nick && <span className="pl-nick">@{it.nick}</span>}
              </span>
              <span className="pl-num">{it.total}</span>
              <span className={it.read ? 'pl-num' : 'pl-none'}>{it.read || 'пока нет'}</span>
              <span className="pl-shelf"><Shelf spines={it.shelf} cap={SHELF_CAP} /></span>
            </div>
          ))}
      </div>

      <div className="pl-list">
        {items.map((it, k) => 'group' in it
          ? <div key={`g${k}`} className="pl-group pl-group--phone"><span>{it.group}</span>{it.note && <em>{it.note}</em>}</div>
          : (
            <Fragment key={it.id}>
              <Link to={it.href} className={`pl-item${it.faded ? ' pl-row--faded' : ''}`}>
                <Monogram name={it.name} size={40} />
                <span className="pl-item-info">
                  <span className="pl-item-name">{it.name}</span>
                  {it.nick && <span className="pl-nick">@{it.nick}</span>}
                  <span className="pl-item-line">
                    <Shelf spines={it.shelf} size="xs" cap={18} />
                    <span>{it.total} {plural(it.total, ['книга', 'книги', 'книг'])} · {it.read ? `${it.read} прочитаны` : 'пока не читали'}</span>
                  </span>
                  {it.awardYears.length > 0 && <span className="pl-item-chip"><Chip tone="gold" size="sm">Книга года {it.awardYears.join(', ')}</Chip></span>}
                </span>
              </Link>
            </Fragment>
          ))}
      </div>
    </>
  )
}
