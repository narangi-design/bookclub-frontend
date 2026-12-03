import { describe, it, expect } from 'vitest'
import { groupBy, year } from './common'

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
