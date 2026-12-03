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
