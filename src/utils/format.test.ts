import { describe, it, expect } from 'vitest'
import { plural } from './format'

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
