// Members: who added what, who got elected
import type { Book, Member } from '@/types'
import { memberName } from './format'

/** Per-member book counts */
export function booksByMember(
  books: Book[],
  members: Array<{ id: number; telegram_username?: string | null; telegram_fullname: string }>,
): Array<{ name: string; count: number }> {
  const counts: Record<number, number> = {}
  for (const b of books) {
    if (b.added_by_member_id != null)
      counts[b.added_by_member_id] = (counts[b.added_by_member_id] ?? 0) + 1
  }
  return members
    .map(m => ({ name: memberName(m), count: counts[m.id] ?? 0 }))
    .filter(m => m.count > 0)
    .sort((a, b) => b.count - a.count)
}

/** Per-member nominated vs elected counts, only members with ≥1 elected book */
export function memberActivityData(
  books: Book[],
  members: Array<{ id: number; telegram_username?: string | null; telegram_fullname: string }>,
): Array<{ name: string; nominated: number; elected: number }> {
  const nominated: Record<number, number> = {}
  const elected: Record<number, number> = {}
  for (const b of books) {
    if (b.added_by_member_id == null) continue
    nominated[b.added_by_member_id] = (nominated[b.added_by_member_id] ?? 0) + 1
    if (b.status === 'read')
      elected[b.added_by_member_id] = (elected[b.added_by_member_id] ?? 0) + 1
  }
  return members
    .map(m => ({ name: memberName(m), nominated: nominated[m.id] ?? 0, elected: elected[m.id] ?? 0 }))
    .filter(m => m.elected > 0)
    .sort((a, b) => b.nominated - a.nominated)
}

/** Sunburst data: members → their books (leaf value = 1) */
export function sunburstMemberData(
  books: Book[],
  members: Member[],
): { name: string; children: Array<{ name: string; children: Array<{ name: string; value: number }> }> } {
  return {
    name: 'Все книги',
    children: members
      .map(m => {
        const memberBooks = books.filter(b => b.added_by_member_id === m.id)
        if (!memberBooks.length) return null
        return {
          name: memberName(m),
          children: memberBooks.map(b => ({ name: b.title.slice(0, 18), value: 1 })),
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.children.length - a.children.length),
  }
}
