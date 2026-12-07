import type { ReactNode } from 'react'
import type { SortState } from '@/hooks'
import Icon from './Icon'

interface Props<K extends string> {
  k: K
  sort: SortState<K>
  children: ReactNode
}

/** A sortable table header: wine with the arrow when it is the current
 *  order (arrow up = ascending), muted otherwise; click cycles the order. */
export default function SortTh<K extends string>({ k, sort, children }: Props<K>) {
  const active = sort.key === k
  return (
    <button
      type="button"
      className={`dtable-th dtable-th--btn${active ? ' dtable-th--sort' : ''}`}
      onClick={() => sort.toggle(k)}
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      {children}
      <Icon name="chevron" size={12} stroke={2} className={`dtable-th-arrow${active && sort.dir === 'asc' ? ' dtable-th-arrow--up' : ''}`} />
    </button>
  )
}

interface NoteProps {
  /** what the order is, e.g. «по имени, от А до Я» */
  label: string
  custom: boolean
  onReset: () => void
}

/** The line above a sortable table: the current order and, once the user has
 *  changed it, the way back to the default one. */
export function SortNote({ label, custom, onReset }: NoteProps) {
  return (
    <div className={`sort-note${custom ? ' sort-note--custom' : ''}`}>
      <span>Порядок: {label}</span>
      {custom && (
        <button type="button" className="sort-note-reset" onClick={onReset}>
          <Icon name="close" size={12} stroke={2} />Сбросить сортировку
        </button>
      )}
    </div>
  )
}
