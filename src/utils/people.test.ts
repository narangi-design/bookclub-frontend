import { describe, it, expect } from 'vitest'
import { shelfOf, initials, countsOf, isActive, sortPeople, peopleSortLabel } from './people'
import { makeBook } from './testFixtures'

describe('shelfOf', () => {
  it('read by date, then queue, then removed; a book of the year is gold', () => {
    const books = [
      makeBook({ id: 1, title: 'a', status: 'removed', added_at: '2022-01-01' }),
      makeBook({ id: 2, title: 'b', status: 'to_read', added_at: '2023-01-01' }),
      makeBook({ id: 3, title: 'c', status: 'read', elected_at: '2024-01-01' }),
      makeBook({ id: 4, title: 'd', status: 'read', elected_at: '2023-01-01' }),
    ]
    expect(shelfOf(books, { 3: 2024 })).toEqual(['read', 'gold', 'to_read', 'removed'])
  })
})

describe('initials', () => {
  it('first and last word', () => {
    expect(initials('Харуки Мураками')).toBe('ХМ')
    expect(initials('Мария и Иван Петровы')).toBe('МП')
  })
  it('one word: first letter and next capital, else second letter', () => {
    expect(initials('GoodLuckyMan')).toBe('GL')
    expect(initials('Mila_Hopeful')).toBe('MH')
    expect(initials('julyyn')).toBe('JU')
  })
})

describe('isActive', () => {
  it('only removed books → not active', () => {
    expect(isActive(countsOf([makeBook({ id: 1, title: 'a', status: 'removed' })]))).toBe(false)
    expect(isActive(countsOf([makeBook({ id: 1, title: 'a' })]))).toBe(true)
  })
})

describe('sortPeople', () => {
  const rows = [
    { name: 'Борис', total: 3, read: 0 },
    { name: 'Анна', total: 3, read: 2 },
    { name: 'Вера', total: 5, read: 1 },
  ]
  it('sorts names A→Я and back', () => {
    expect(sortPeople(rows, 'name', 'asc').map(r => r.name)).toEqual(['Анна', 'Борис', 'Вера'])
    expect(sortPeople(rows, 'name', 'desc').map(r => r.name)).toEqual(['Вера', 'Борис', 'Анна'])
  })
  it('breaks ties by most books, then name', () => {
    expect(sortPeople(rows, 'total', 'desc').map(r => r.name)).toEqual(['Вера', 'Анна', 'Борис'])
    expect(sortPeople(rows, 'read', 'asc').map(r => r.name)).toEqual(['Борис', 'Вера', 'Анна'])
  })
  it('does not mutate the input', () => {
    sortPeople(rows, 'name', 'desc')
    expect(rows[0].name).toBe('Борис')
  })
})

describe('peopleSortLabel', () => {
  it('says the order in words', () => {
    expect(peopleSortLabel('name', 'asc', 'книг')).toBe('по имени, от А до Я')
    expect(peopleSortLabel('total', 'desc', 'предложенных книг')).toBe('сначала больше предложенных книг')
    expect(peopleSortLabel('read', 'asc', 'книг')).toBe('сначала меньше прочитанных книг')
  })
})
