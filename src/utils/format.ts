// Text formatting: dates, member names, Russian plurals
import type { Member } from '@/types'

export function memberName(m: Pick<Member, 'telegram_username' | 'telegram_fullname'>): string {
  return m.telegram_username ?? m.telegram_fullname
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric', month: 'short', year: 'numeric',
  }).format(new Date(iso))
}

/** "1 сентября 2023" */
export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(iso))
    .replace(/\s*г\.$/, '')
}

const SHORT_MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

/** "окт 2022" */
export function formatMonthYear(iso: string): string {
  return `${SHORT_MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
}

/**
 * Russian plural form for a number: forms are [1, 2–4, 5+], e.g.
 * ['книга', 'книги', 'книг']. 11–14 take the 5+ form (11 книг); a
 * fractional number takes the 2–4 form (9,7 книги).
 */
export function plural(n: number, [one, few, many]: [string, string, string]): string {
  if (!Number.isInteger(n)) return few
  const mod10 = Math.abs(n) % 10
  const mod100 = Math.abs(n) % 100
  if (mod100 >= 11 && mod100 <= 14) return many
  if (mod10 === 1) return one
  if (mod10 >= 2 && mod10 <= 4) return few
  return many
}
