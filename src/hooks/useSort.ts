import { useSearchParams } from 'react-router-dom'

import type { SortDir } from '@/utils'

export type { SortDir }

export interface SortState<K extends string> {
  key: K
  dir: SortDir
  /** true when the user picked an order; false = the page's default order */
  custom: boolean
  /** header click: a new column starts in its natural direction, the second
   *  click flips it, the third returns to the default order */
  toggle: (key: K) => void
  reset: () => void
}

/**
 * Table sorting kept in the URL (`?sort=name.asc`), so «back» from a book or a
 * person returns to the same order. `natural` gives each sortable column its
 * first-click direction (text A→Я, numbers and dates biggest/newest first).
 */
export function useSort<K extends string>(natural: Record<K, SortDir>, def: { key: K; dir: SortDir }): SortState<K> {
  const [params, setParams] = useSearchParams()
  const [rawKey, rawDir] = (params.get('sort') ?? '').split('.')
  const valid = rawKey in natural && (rawDir === 'asc' || rawDir === 'desc')
  const custom = valid && !(rawKey === def.key && rawDir === def.dir)
  const key = (custom ? rawKey : def.key) as K
  const dir = (custom ? rawDir : def.dir) as SortDir

  const set = (value: string | null) => setParams(prev => {
    const next = new URLSearchParams(prev)
    if (value) next.set('sort', value); else next.delete('sort')
    return next
  }, { replace: true })

  const toggle = (k: K) => {
    if (k !== key) return set(`${k}.${natural[k]}`)
    const flipped: SortDir = dir === 'asc' ? 'desc' : 'asc'
    // the default column flips once, then comes back; any other column goes
    // natural → flipped → default
    if (!custom || dir === natural[k]) return set(k === def.key && flipped === def.dir ? null : `${k}.${flipped}`)
    set(null)
  }

  return { key, dir, custom, toggle, reset: () => set(null) }
}
