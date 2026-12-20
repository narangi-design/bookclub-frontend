import { describe, it, expect } from 'vitest'
import { buildBookHistory, booksAddedByMonth, avgDaysToElect, firstElectedAt, queueYears, chosenWithoutPoll } from './books'
import { makeBook, makePoll, makeVote, makeAwardVote } from './testFixtures'

describe('avgDaysToElect', () => {
  it('computes rounded average days from added_at to elected_at', () => {
    const books = [
      makeBook({ id: 1, title: 'A', status: 'read', added_at: '2023-01-01', elected_at: '2023-01-11' }), // 10 days
      makeBook({ id: 2, title: 'B', status: 'read', added_at: '2023-01-01', elected_at: '2023-01-21' }), // 20 days
    ]
    expect(avgDaysToElect(books)).toBe(15)
  })

  it('ignores non-read books', () => {
    const books = [
      makeBook({ id: 1, title: 'A', status: 'to_read', added_at: '2023-01-01', elected_at: '2023-02-01' }),
    ]
    expect(avgDaysToElect(books)).toBe(0)
  })

  it('returns 0 for empty list', () => {
    expect(avgDaysToElect([])).toBe(0)
  })
})

describe('booksAddedByMonth', () => {
  const books = [
    makeBook({ id: 1, title: 'A', added_at: '2023-03-10' }),
    makeBook({ id: 2, title: 'B', added_at: '2023-03-25' }),
    makeBook({ id: 3, title: 'C', added_at: '2023-05-01' }),
    makeBook({ id: 4, title: 'D', added_at: null }),
  ]

  it('groups by YYYY-MM and sorts chronologically', () => {
    const result = booksAddedByMonth(books)
    expect(result).toEqual([
      { month: '2023-03', count: 2 },
      { month: '2023-05', count: 1 },
    ])
  })
})

describe('buildBookHistory', () => {
  it('returns just "added" for a book with no poll/award activity', () => {
    const book = makeBook({ id: 1, title: 'Solo', added_at: '2022-01-01', added_by_member_id: 3 })
    const events = buildBookHistory(book, [], [], [], [])
    expect(events).toEqual([{ type: 'added', date: '2022-01-01', added_by_member_id: 3 }])
  })

  it('merges a stage-1 + stage-2 runoff into a single poll event', () => {
    const book = makeBook({ id: 1, title: 'Runoff Book', status: 'read', added_at: '2022-01-01' })
    const polls = [
      makePoll({ id: 10, date: '2022-02-01', stage: 1, winner_book_id: null }),
      makePoll({ id: 11, date: '2022-02-02', stage: 2, parent_poll_id: 10, winner_book_id: 1 }),
    ]
    const votes = [
      makeVote(1, 10, 1, 5),
      makeVote(2, 10, 2, 5),
      makeVote(3, 11, 1, 8),
      makeVote(4, 11, 2, 4),
    ]
    const events = buildBookHistory(book, polls, votes, [], [])
    expect(events).toHaveLength(2)
    const pollEvent = events[0]
    expect(pollEvent).toMatchObject({ type: 'poll', session_id: 10, date: '2022-02-01', is_win: true })
    if (pollEvent.type !== 'poll') throw new Error('expected poll event')
    expect(pollEvent.stage2?.id).toBe(11)
    expect(pollEvent.votes).toHaveLength(4)
  })

  it('marks a losing session as is_win: false and orders sessions newest first', () => {
    const book = makeBook({ id: 1, title: 'Loser', added_at: '2022-01-01' })
    const polls = [
      makePoll({ id: 20, date: '2022-03-01', winner_book_id: 2 }),
      makePoll({ id: 21, date: '2022-05-01', winner_book_id: 3 }),
    ]
    const votes = [
      makeVote(1, 20, 1, 3), makeVote(2, 20, 2, 7),
      makeVote(3, 21, 1, 2), makeVote(4, 21, 3, 9),
    ]
    const events = buildBookHistory(book, polls, votes, [], [])
    expect(events.map(e => e.type)).toEqual(['poll', 'poll', 'added'])
    if (events[0].type !== 'poll' || events[1].type !== 'poll') throw new Error('expected poll events')
    expect(events[0].session_id).toBe(21) // newer session first
    expect(events[0].is_win).toBe(false)
    expect(events[1].session_id).toBe(20)
  })

  it('adds a "chosen" event for a book chosen out of turn', () => {
    const book = makeBook({ id: 1, title: 'Вне очереди', status: 'read', added_at: '2022-01-01', elected_at: '2022-06-01', elected_method: 'decision' })
    expect(buildBookHistory(book, [], [], [], [])).toEqual([
      { type: 'chosen', date: '2022-06-01', method: 'decision' },
      { type: 'added', date: '2022-01-01', added_by_member_id: null },
    ])
  })

  it('puts the choice after a tie above that same-day poll', () => {
    const book = makeBook({ id: 1, title: 'Ничья', status: 'read', added_at: '2022-01-01', elected_at: '2022-02-01', elected_poll_id: 10, elected_method: 'tiebreak' })
    const polls = [makePoll({ id: 10, date: '2022-02-01' })]
    const votes = [makeVote(1, 10, 1, 4), makeVote(2, 10, 2, 4)]
    const events = buildBookHistory(book, polls, votes, [], [])
    expect(events.map(e => e.type)).toEqual(['chosen', 'poll', 'added'])
    expect(events[1]).toMatchObject({ is_win: false })
  })

  it('adds no "chosen" event for a poll winner', () => {
    const book = makeBook({ id: 1, title: 'Победа', status: 'read', elected_at: '2022-02-01', elected_poll_id: 10, elected_method: 'poll' })
    expect(buildBookHistory(book, [], [], [], []).map(e => e.type)).toEqual(['added'])
  })

  it('puts "removed" first for a removed book', () => {
    const book = makeBook({ id: 1, title: 'Gone', status: 'removed', added_at: '2022-01-01' })
    const events = buildBookHistory(book, [], [], [], [])
    expect(events[0]).toEqual({ type: 'removed' })
    expect(events[events.length - 1].type).toBe('added')
  })

  it('includes an award event only when the book won that year, sorted after poll sessions', () => {
    const book = makeBook({ id: 1, title: 'Winner', added_at: '2022-01-01' })
    const polls = [makePoll({ id: 30, date: '2022-06-01', winner_book_id: 1 })]
    const votes = [makeVote(1, 30, 1, 5)]
    const awardVotes = [
      makeAwardVote({ id: 1, year: 2022, book_id: 1, liked_votes: 4, is_winner: true }),
      makeAwardVote({ id: 2, year: 2022, book_id: 99, liked_votes: 9, is_winner: true }), // other book, ignored
      makeAwardVote({ id: 3, year: 2021, book_id: 1, liked_votes: 1, is_winner: false }), // not a win, ignored
    ]
    const awardEvents = [{ year: 2022, total_voters: 8, avg_books_read: null }]
    const events = buildBookHistory(book, polls, votes, awardVotes, awardEvents)
    expect(events.map(e => e.type)).toEqual(['award', 'poll', 'added'])
    expect(events[0]).toMatchObject({ type: 'award', year: 2022, liked_votes: 4, total_voters: 8 })
  })
})

describe('queueYears', () => {
  const read = (id: number, elected_at: string) => makeBook({ id, title: `r${id}`, status: 'read', elected_at })
  const queued = (id: number) => makeBook({ id, title: `q${id}` })

  it('first elected date is the earliest', () => {
    expect(firstElectedAt([read(1, '2023-05-01'), read(2, '2022-03-10'), queued(3)])).toBe('2022-03-10')
  })

  it('waiting books ÷ yearly pace', () => {
    // 4 books in 2 years = 2 a year; 10 waiting → 5 years
    const books = [read(1, '2022-01-01'), read(2, '2022-07-01'), read(3, '2023-01-01'), read(4, '2023-07-01'),
      ...Array.from({ length: 10 }, (_, i) => queued(10 + i))]
    expect(queueYears(books, new Date('2024-01-01'))).toBe(5)
  })

  it('null without any read book', () => {
    expect(queueYears([queued(1)])).toBeNull()
  })
})

describe('chosenWithoutPoll', () => {
  it('names how a book was chosen when it was not a poll win', () => {
    expect(chosenWithoutPoll(makeBook({ id: 1, title: 'A', elected_at: '2024-01-01', elected_method: 'decision' }))).toBe('decision')
    expect(chosenWithoutPoll(makeBook({ id: 1, title: 'A', elected_at: '2024-01-01', elected_method: 'tiebreak' }))).toBe('tiebreak')
    expect(chosenWithoutPoll(makeBook({ id: 1, title: 'A', elected_at: '2024-01-01', elected_method: 'poll' }))).toBeNull()
    expect(chosenWithoutPoll(makeBook({ id: 1, title: 'A' }))).toBeNull()
  })
})
