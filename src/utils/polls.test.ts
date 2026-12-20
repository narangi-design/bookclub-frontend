import { describe, it, expect } from 'vitest'
import { pollVotesToEntries, topRunnerUps, luckyBooks, unluckyBooks, buriedBooks, medianVoters, sessionVoters, pollSessions } from './polls'
import { makeBook, makePoll, makeVote } from './testFixtures'

describe('pollVotesToEntries', () => {
  const bookById = {
    1: makeBook({ id: 1, title: 'Мастер и Маргарита', author_id: 10 }),
    2: makeBook({ id: 2, title: 'Дюна', author_id: null }),
  }
  const authorById = { 10: 'Михаил Булгаков' }

  it('formats title with author when author exists', () => {
    const votes = [makeVote(1, 5, 1, 7)]
    const entries = pollVotesToEntries(votes, bookById, authorById)
    expect(entries[0].title).toBe('«Мастер и Маргарита», Михаил Булгаков')
  })

  it('formats title without author when author_id is null', () => {
    const votes = [makeVote(1, 5, 2, 3)]
    const entries = pollVotesToEntries(votes, bookById, authorById)
    expect(entries[0].title).toBe('«Дюна»')
  })

  it('falls back to #id when book not found', () => {
    const votes = [makeVote(1, 5, 99, 2)]
    const entries = pollVotesToEntries(votes, bookById, authorById)
    expect(entries[0].title).toBe('#99')
  })

  it('uses book_id as key and votes_count as value', () => {
    const votes = [makeVote(1, 5, 1, 7)]
    const entries = pollVotesToEntries(votes, bookById, authorById)
    expect(entries[0].key).toBe(1)
    expect(entries[0].value).toBe(7)
  })

  it('preserves order of input votes', () => {
    const votes = [makeVote(1, 5, 2, 3), makeVote(2, 5, 1, 7)]
    const entries = pollVotesToEntries(votes, bookById, authorById)
    expect(entries[0].key).toBe(2)
    expect(entries[1].key).toBe(1)
  })

  it('returns empty array for empty votes', () => {
    expect(pollVotesToEntries([], bookById, authorById)).toEqual([])
  })
})

describe('topRunnerUps', () => {
  const books = [
    makeBook({ id: 1, title: 'A', status: 'to_read' }),
    makeBook({ id: 2, title: 'B', status: 'read', elected_poll_id: 10 }),
    makeBook({ id: 3, title: 'C', status: 'to_read' }),
  ]

  describe('without runoff', () => {
    const polls = [makePoll({ id: 10, date: '2023-01-01', stage: 1, winner_book_id: 2 })]
    const votes = [
      makeVote(1, 10, 2, 8), // winner
      makeVote(2, 10, 1, 5), // 2nd
      makeVote(3, 10, 3, 5), // 2nd (tie)
    ]

    it('counts tied second-place finishes', () => {
      const result = topRunnerUps(books, polls, votes)
      const ids = result.map(x => x.book.id)
      expect(ids).toContain(1)
      expect(ids).toContain(3)
      expect(ids).not.toContain(2)
    })
  })

  describe('with runoff', () => {
    const polls = [
      makePoll({ id: 10, date: '2023-01-01', stage: 1, winner_book_id: null }),
      makePoll({ id: 11, date: '2023-01-08', stage: 2, parent_poll_id: 10, winner_book_id: 2 }),
    ]
    const votes = [
      makeVote(1, 10, 1, 6), makeVote(2, 10, 2, 5), makeVote(3, 10, 3, 3),
      makeVote(4, 11, 1, 4), makeVote(5, 11, 2, 7), // book 2 wins runoff
    ]

    it('uses runoff participants excluding winner', () => {
      const result = topRunnerUps(books, polls, votes)
      expect(result.map(x => x.book.id)).toContain(1)
      expect(result.map(x => x.book.id)).not.toContain(2)
    })
  })

  it('filters to to_read only when onlyToRead=true', () => {
    const polls = [makePoll({ id: 10, date: '2023-01-01', stage: 1, winner_book_id: 2 })]
    const votes = [
      makeVote(1, 10, 2, 8),
      makeVote(2, 10, 1, 5),
      makeVote(3, 10, 3, 5),
    ]
    const result = topRunnerUps(books, polls, votes, 10, true)
    expect(result.every(x => x.book.status === 'to_read')).toBe(true)
  })
})

describe('lucky, unlucky and buried books', () => {
  const polls = [
    makePoll({ id: 1, date: '2023-01-10' }),
    makePoll({ id: 2, date: '2023-02-10' }),
    makePoll({ id: 3, date: '2023-02-11', stage: 2, parent_poll_id: 2 }),
    makePoll({ id: 4, date: '2023-03-10' }),
  ]
  const books = [
    // added right before poll 2, elected there via its runoff → lucky
    makeBook({ id: 1, title: 'Сразу', status: 'read', elected_poll_id: 3, elected_at: '2023-02-11', added_at: '2023-01-20' }),
    // three sessions, elected in the last → 2 lost
    makeBook({ id: 2, title: 'Дождалась', status: 'read', elected_poll_id: 4, elected_at: '2023-03-10' }),
    // three sessions, never elected → 3 lost; last seen in March
    makeBook({ id: 3, title: 'Вечная', status: 'to_read', added_at: '2022-12-01' }),
    // never polled, added long ago → buried the longest
    makeBook({ id: 4, title: 'Забытая', status: 'to_read', added_at: '2022-05-01' }),
    // read without a poll — ignored by lucky
    makeBook({ id: 5, title: 'Без опроса', status: 'read', elected_at: '2022-06-01' }),
    // added before poll 1, skipped it, won its first appearance in poll 4 → not lucky
    makeBook({ id: 6, title: 'Пропустила', status: 'read', elected_poll_id: 4, elected_at: '2023-03-10', added_at: '2023-01-01' }),
  ]
  const votes = [
    makeVote(1, 2, 1, 5), makeVote(2, 3, 1, 7),
    makeVote(3, 1, 2, 1), makeVote(4, 2, 2, 2), makeVote(5, 4, 2, 6),
    makeVote(6, 1, 3, 3), makeVote(7, 2, 3, 4), makeVote(8, 4, 3, 1),
    makeVote(9, 4, 6, 2),
  ]

  it('luckyBooks: elected in the very next poll after being added', () => {
    expect(luckyBooks(books, polls, votes).map(b => b.id)).toEqual([1])
  })

  it('luckyBooks: a book picked out of its first poll\'s tie didn\'t win it', () => {
    const tied = makeBook({ id: 7, title: 'После ничьей', status: 'read', elected_poll_id: 2, elected_method: 'tiebreak', elected_at: '2023-02-12', added_at: '2023-01-25' })
    expect(luckyBooks([...books, tied], polls, [...votes, makeVote(10, 2, 7, 5)]).map(b => b.id)).toEqual([1])
  })

  it('unluckyBooks: never-elected books only, by sessions lost', () => {
    expect(unluckyBooks(books, polls, votes).map(x => [x.book.id, x.lost])).toEqual([[3, 3]])
  })

  it('buriedBooks: to_read only, since last poll or since added', () => {
    expect(buriedBooks(books, polls, votes)).toEqual([
      { book: books[3], since: '2022-05-01', everPolled: false },
      { book: books[2], since: '2023-03-10', everPolled: true },
    ])
  })
})

describe('sessionVoters', () => {
  it('the larger of the two rounds, either may be unknown', () => {
    const s1 = makePoll({ id: 1, date: '2024-01-01', total_voters: 12 })
    expect(sessionVoters({ stage1: s1, stage2: null })).toBe(12)
    expect(sessionVoters({ stage1: s1, stage2: makePoll({ id: 2, date: '2024-01-01', stage: 2, parent_poll_id: 1, total_voters: 15 }) })).toBe(15)
    expect(sessionVoters({ stage1: s1, stage2: makePoll({ id: 2, date: '2024-01-01', stage: 2, parent_poll_id: 1, total_voters: 9 }) })).toBe(12)
    expect(sessionVoters({ stage1: makePoll({ id: 1, date: '2024-01-01' }), stage2: makePoll({ id: 2, date: '2024-01-01', stage: 2, parent_poll_id: 1, total_voters: 9 }) })).toBe(9)
    expect(sessionVoters({ stage1: makePoll({ id: 1, date: '2024-01-01' }), stage2: null })).toBeNull()
  })
})

describe('pollSessions', () => {
  it('pairs each first round with its runoff, oldest first', () => {
    const s2 = makePoll({ id: 3, date: '2024-02-03', stage: 2, parent_poll_id: 2 })
    const polls = [makePoll({ id: 2, date: '2024-02-01' }), s2, makePoll({ id: 1, date: '2024-01-01' })]
    expect(pollSessions(polls).map(s => [s.stage1.id, s.stage2?.id ?? null])).toEqual([[1, null], [2, 3]])
    expect(pollSessions(polls)[1].stage2).toBe(s2)
  })
})

describe('medianVoters', () => {
  it('median over sessions, a session counting its larger round, unknown counts skipped', () => {
    const polls = [
      makePoll({ id: 1, date: '2024-01-01', total_voters: 10 }),
      makePoll({ id: 2, date: '2024-02-01', total_voters: 16 }),
      makePoll({ id: 3, date: '2024-03-01', total_voters: 12 }),
      makePoll({ id: 4, date: '2024-03-08', stage: 2, parent_poll_id: 3, total_voters: 14 }),
      makePoll({ id: 5, date: '2024-04-01' }),
    ]
    expect(medianVoters(polls)).toBe(14)
    expect(medianVoters([])).toBeNull()
  })
})
