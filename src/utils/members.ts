// Members: who added what, who got elected
import type { Book } from '@/types'
import { memberName } from './format'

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
