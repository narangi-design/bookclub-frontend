import { describe, it, expect } from 'vitest'
import { groupBy, year, sortCompare } from './common'

describe('groupBy', () => {
  it('groups items by the key function', () => {
    const result = groupBy(['apple', 'apricot', 'banana'], s => s[0])
    expect(result['a']).toEqual(['apple', 'apricot'])
    expect(result['b']).toEqual(['banana'])
  })

  it('returns empty object for empty array', () => {
    expect(groupBy([], (s: string) => s)).toEqual({})
  })
})

describe('year', () => {
  it('extracts the 4-digit year from an ISO date', () => {
    expect(year('2023-07-15')).toBe('2023')
  })
})

describe('sortCompare', () => {
  it('compares numbers numerically and text in Russian order', () => {
    expect(sortCompare(2, 10, 'asc')).toBeLessThan(0)
    expect(sortCompare('Ёжик', 'Жук', 'asc')).toBeLessThan(0)
    expect(sortCompare('а', 'б', 'desc')).toBeGreaterThan(0)
  })
  it('puts empties last in both directions', () => {
    expect(['b', null, 'a', ''].sort((x, y) => sortCompare(x, y, 'asc'))).toEqual(['a', 'b', null, ''])
    expect(['b', null, 'a'].sort((x, y) => sortCompare(x, y, 'desc'))).toEqual(['b', 'a', null])
  })
})
