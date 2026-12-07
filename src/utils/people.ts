// People (authors and members) as lists of books: shelves, initials, groups
import type { Book } from '@/types'
import { sortCompare, type SortDir } from './common'

export type Spine = 'read' | 'to_read' | 'removed' | 'gold'

const RANK: Record<Book['status'], number> = { read: 1, to_read: 2, removed: 3 }

/**
 * A person's books as spines on a shelf: read (oldest first), then the queue,
 * then removed. A book of the year is a gold spine.
 */
export function shelfOf(books: Book[], yearById: Record<number, number> = {}): Spine[] {
  return [...books]
    .sort((a, b) => RANK[a.status] - RANK[b.status]
      || (a.elected_at ?? a.added_at ?? '').localeCompare(b.elected_at ?? b.added_at ?? ''))
    .map(b => (yearById[b.id] ? 'gold' : b.status))
}

/** Two letters for a monogram: first + last word ("Харуки Мураками" → ХМ),
 *  or for one word its first letter and next capital ("GoodLuckyMan" → GL). */
export function initials(name: string): string {
  const words = name.replace(/^@/, '').split(/[\s_]+/).filter(w => w && w !== 'и')
  if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase()
  const w = words[0] ?? ''
  if (w.length < 2) return w.toUpperCase()
  const cap = w.slice(1).match(/[A-ZА-ЯЁ]/)
  return (w[0] + (cap ? cap[0] : w[1])).toUpperCase()
}

export interface PersonCounts {
  total: number
  read: number
  queue: number
  removed: number
}

export function countsOf(books: Book[]): PersonCounts {
  return {
    total: books.length,
    read: books.filter(b => b.status === 'read').length,
    queue: books.filter(b => b.status === 'to_read').length,
    removed: books.filter(b => b.status === 'removed').length,
  }
}

/** Active member: has a book that was read or is still waiting. Only removed
 *  books left, or none at all — not active. */
export function isActive(c: PersonCounts): boolean {
  return c.read > 0 || c.queue > 0
}

// ── Sorting the authors / members tables ──────────────────────────────────

export type PeopleSortKey = 'name' | 'total' | 'read'

/** First-click direction per column */
export const PEOPLE_SORT: Record<PeopleSortKey, SortDir> = { name: 'asc', total: 'desc', read: 'desc' }
/** The default order: most books first */
export const PEOPLE_SORT_DEFAULT = { key: 'total', dir: 'desc' } as { key: PeopleSortKey; dir: SortDir }

/** Sorts rows by the chosen column; ties fall back to most books, then name */
export function sortPeople<T extends { name: string; total: number; read: number }>(rows: T[], key: PeopleSortKey, dir: SortDir): T[] {
  return [...rows].sort((a, b) =>
    sortCompare(a[key], b[key], dir) || b.total - a.total || a.name.localeCompare(b.name, 'ru'))
}

/** «Порядок: …» line; `totalWhat` names the books column in the genitive
 *  plural («книг», «предложенных книг») */
export function peopleSortLabel(key: PeopleSortKey, dir: SortDir, totalWhat: string): string {
  if (key === 'name') return dir === 'asc' ? 'по имени, от А до Я' : 'по имени, от Я до А'
  const what = key === 'total' ? totalWhat : 'прочитанных книг'
  return `сначала ${dir === 'desc' ? 'больше' : 'меньше'} ${what}`
}
