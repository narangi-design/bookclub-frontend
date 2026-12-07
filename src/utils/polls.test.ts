import { describe, it, expect } from 'vitest'
import { pollVotesToEntries, totalVotesForPoll, pollAppearances, avgVotesPerPoll, topBooksByVotes, mostNominatedUnelected, pollCompetitivenessData, stageDepthDistribution, pollPredictabilityData, topRunnerUps, pollGapTimeline, luckyBooks, unluckyBooks, buriedBooks, medianVoters } from './polls'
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

describe('totalVotesForPoll', () => {
  const votes = [
    makeVote(1, 10, 1, 5),
    makeVote(2, 10, 2, 3),
    makeVote(3, 20, 1, 8),
  ]

  it('sums votes for the given poll', () => {
    expect(totalVotesForPoll(10, votes)).toBe(8)
  })

  it('returns 0 for unknown poll', () => {
    expect(totalVotesForPoll(99, votes)).toBe(0)
  })
})

describe('pollAppearances', () => {
  const votes = [
    makeVote(1, 10, 1, 5),
    makeVote(2, 11, 1, 3),
    makeVote(3, 10, 2, 8),
  ]

  it('counts distinct polls a book appeared in', () => {
    expect(pollAppearances(1, votes)).toBe(2)
    expect(pollAppearances(2, votes)).toBe(1)
  })

  it('returns 0 for a book with no votes', () => {
    expect(pollAppearances(99, votes)).toBe(0)
  })
})

describe('avgVotesPerPoll', () => {
  const votes = [
    makeVote(1, 10, 1, 4),
    makeVote(2, 11, 1, 6),
  ]

  it('returns average votes across all poll appearances', () => {
    expect(avgVotesPerPoll(1, votes)).toBe(5)
  })

  it('returns 0 when book has no votes', () => {
    expect(avgVotesPerPoll(99, votes)).toBe(0)
  })
})

describe('pollGapTimeline', () => {
  const polls = [
    makePoll({ id: 1, date: '2023-01-01' }),
    makePoll({ id: 2, date: '2023-01-15' }),  // 14 days
    makePoll({ id: 3, date: '2023-02-04' }),  // 20 days
  ]

  it('returns gaps in days between consecutive polls', () => {
    const result = pollGapTimeline(polls)
    expect(result).toEqual([
      { date: '2023-01-15', gap: 14 },
      { date: '2023-02-04', gap: 20 },
    ])
  })

  it('returns empty for fewer than 2 polls', () => {
    expect(pollGapTimeline([makePoll({ id: 1, date: '2023-01-01' })])).toEqual([])
  })
})

describe('pollCompetitivenessData', () => {
  const polls = [makePoll({ id: 1, date: '2023-01-01' })]
  const votes = [
    makeVote(1, 1, 10, 10),
    makeVote(2, 1, 11, 5),
    makeVote(3, 1, 12, 2),
  ]

  it('computes ratio of 2nd to 1st place votes as percentage', () => {
    const result = pollCompetitivenessData(polls, votes)
    expect(result[0].ratio).toBe(50) // 5/10 * 100
  })

  it('returns 0 ratio if only one book in poll', () => {
    const singleVote = [makeVote(1, 1, 10, 8)]
    const result = pollCompetitivenessData(polls, singleVote)
    expect(result[0].ratio).toBe(0)
  })
})

describe('stageDepthDistribution', () => {
  const polls = [
    makePoll({ id: 1, date: '2023-01-01', stage: 1 }),
    makePoll({ id: 2, date: '2023-02-01', stage: 1 }),
    makePoll({ id: 3, date: '2023-03-01', stage: 1 }),
    makePoll({ id: 4, date: '2023-02-08', stage: 2, parent_poll_id: 2 }),
  ]

  it('separates polls with and without runoffs', () => {
    const result = stageDepthDistribution(polls)
    expect(result).toEqual([
      { label: '1 этап', value: 2 },
      { label: '2 этапа', value: 1 },
    ])
  })
})

describe('mostNominatedUnelected', () => {
  const books = [
    makeBook({ id: 1, title: 'Won', elected_poll_id: 5 }),
    makeBook({ id: 2, title: 'Never A', elected_poll_id: null }),
    makeBook({ id: 3, title: 'Never B', elected_poll_id: null }),
  ]
  const votes = [
    makeVote(1, 10, 2, 3),
    makeVote(2, 11, 2, 4),
    makeVote(3, 10, 3, 1),
    makeVote(4, 10, 1, 7), // won book — excluded
  ]

  it('returns only unelected books sorted by nomination count', () => {
    const result = mostNominatedUnelected(books, votes)
    expect(result[0].book.title).toBe('Never A')
    expect(result[0].nominations).toBe(2)
    expect(result[1].book.title).toBe('Never B')
  })

  it('excludes elected books', () => {
    const result = mostNominatedUnelected(books, votes)
    expect(result.every(x => x.book.elected_poll_id === null)).toBe(true)
  })
})

describe('topBooksByVotes', () => {
  const books = [
    makeBook({ id: 1, title: 'A' }),
    makeBook({ id: 2, title: 'B' }),
    makeBook({ id: 3, title: 'C' }),
  ]
  const votes = [
    makeVote(1, 10, 1, 3),
    makeVote(2, 10, 2, 7),
    makeVote(3, 11, 2, 5),
    makeVote(4, 11, 3, 1),
  ]

  it('returns books sorted by total votes descending', () => {
    const result = topBooksByVotes(books, votes)
    expect(result[0].book.title).toBe('B') // 12 total
    expect(result[1].book.title).toBe('A') // 3 total
    expect(result[2].book.title).toBe('C') // 1 total
  })

  it('respects the n limit', () => {
    expect(topBooksByVotes(books, votes, 2)).toHaveLength(2)
  })
})

describe('pollPredictabilityData', () => {
  const polls = [
    makePoll({ id: 1, date: '2023-01-01', winner_book_id: 2 }),
    makePoll({ id: 2, date: '2023-02-01', winner_book_id: null }), // skipped
  ]
  const votes = [
    makeVote(1, 1, 1, 8),
    makeVote(2, 1, 2, 5), // winner
  ]
  const book2 = makeBook({ id: 2, title: 'BookB' })
  const bookById = { 1: makeBook({ id: 1, title: 'BookA' }), 2: book2 }

  it('includes only polls with a winner, with correct vote counts', () => {
    const result = pollPredictabilityData(polls, votes, bookById)
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ date: '2023-01-01', winnerVotes: 5, maxVotes: 8, winner: 'BookB' })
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

describe('medianVoters', () => {
  it('median of first-round counts, runoffs and unknown counts skipped', () => {
    const polls = [
      makePoll({ id: 1, date: '2024-01-01', total_voters: 10 }),
      makePoll({ id: 2, date: '2024-02-01', total_voters: 16 }),
      makePoll({ id: 3, date: '2024-03-01', total_voters: 12 }),
      makePoll({ id: 4, date: '2024-03-08', stage: 2, parent_poll_id: 3, total_voters: 30 }),
      makePoll({ id: 5, date: '2024-04-01' }),
    ]
    expect(medianVoters(polls)).toBe(12)
    expect(medianVoters([])).toBeNull()
  })
})
