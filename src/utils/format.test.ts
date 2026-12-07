import { describe, it, expect } from 'vitest'
import { plural, formatDate, formatTableDate, formatDuration, monthYearGen } from './format'

describe('plural', () => {
  const books = (n: number) => plural(n, ['книга', 'книги', 'книг'])

  it('picks the form by the last digit', () => {
    expect([1, 2, 4, 5, 9, 0].map(books)).toEqual(['книга', 'книги', 'книги', 'книг', 'книг', 'книг'])
  })

  it('11–14 take the many form, 21–24 follow the last digit', () => {
    expect([11, 12, 14, 21, 22, 25, 111, 101].map(books)).toEqual(['книг', 'книг', 'книг', 'книга', 'книги', 'книг', 'книг', 'книга'])
  })

  it('fractions take the few form', () => {
    expect([9.7, 1.5, 0.5].map(books)).toEqual(['книги', 'книги', 'книги'])
  })
})

describe('dates', () => {
  it('human date has no «г.»', () => {
    expect(formatDate('2026-10-09')).toBe('9 окт. 2026')
    expect(formatDate('2024-05-09T12:00:00Z')).toBe('9 мая 2024')
  })

  it('table date is dd.mm.yyyy', () => {
    expect(formatTableDate('2026-10-09')).toBe('09.10.2026')
    expect(formatTableDate('2024-05-09T23:30:00Z')).toBe('09.05.2024')
  })
})

describe('formatDuration', () => {
  it('years and months', () => {
    expect(formatDuration('2024-05-09', '2026-10-21')).toBe('2 года и 5 месяцев')
    expect(formatDuration('2025-01-10', '2026-01-10')).toBe('1 год')
    expect(formatDuration('2026-01-10', '2026-08-09')).toBe('6 месяцев')
    expect(formatDuration('2026-01-10', '2026-01-30')).toBe('меньше месяца')
  })
})

describe('monthYearGen', () => {
  it('genitive month and year', () => {
    expect(monthYearGen('2022-10-31')).toBe('октября 2022')
  })
})
