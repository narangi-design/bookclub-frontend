// Small generic helpers shared by the other utils modules

/** Group an array by a string key */
export function groupBy<T>(items: T[], key: (item: T) => string): Record<string, T[]> {
  return items.reduce<Record<string, T[]>>((acc, item) => {
    const k = key(item)
    ;(acc[k] ??= []).push(item)
    return acc
  }, {})
}

/** Extract year from an ISO date string */
export function year(date: string): string {
  return date.slice(0, 4)
}

export type SortDir = 'asc' | 'desc'

/** Compare for a table sort: empties (null, '') always last, whatever the
 *  direction; numbers numerically, everything else by Russian collation. */
export function sortCompare(a: string | number | null | undefined, b: string | number | null | undefined, dir: SortDir): number {
  const ea = a == null || a === '', eb = b == null || b === ''
  if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1
  const c = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'ru')
  return dir === 'asc' ? c : -c
}
