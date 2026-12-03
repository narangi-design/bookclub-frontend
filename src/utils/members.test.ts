import { describe, it, expect } from 'vitest'
import { booksByMember } from './members'
import { makeBook } from './testFixtures'

describe('booksByMember', () => {
  const members = [
    { id: 1, telegram_username: 'alice', telegram_fullname: 'alice' },
    { id: 2, telegram_username: 'bob', telegram_fullname: 'bob' },
    { id: 3, telegram_username: 'carol', telegram_fullname: 'carol' }, // no books
  ]
  const books = [
    makeBook({ id: 1, title: 'A', added_by_member_id: 1 }),
    makeBook({ id: 2, title: 'B', added_by_member_id: 1 }),
    makeBook({ id: 3, title: 'C', added_by_member_id: 2 }),
  ]

  it('counts books per member, sorted descending, excludes members with 0', () => {
    const result = booksByMember(books, members)
    expect(result).toEqual([
      { name: 'alice', count: 2 },
      { name: 'bob', count: 1 },
    ])
    expect(result.find(u => u.name === 'carol')).toBeUndefined()
  })
})
