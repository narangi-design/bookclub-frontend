import { describe, it, expect } from 'vitest'
import { longestWaits, fastestPick, eternalSecond, landslide, loveHate, yearPollFacts } from './nominations'
import { makeBook, makePoll, makeVote, makeAwardVote } from './testFixtures'

const books = [
  makeBook({ id: 1, title: 'Долго', added_at: '2024-05-09', elected_at: '2026-10-21', status: 'read' }),
  makeBook({ id: 2, title: 'Тоже долго', added_at: '2024-05-04', elected_at: '2026-07-22', status: 'read' }),
  makeBook({ id: 3, title: 'Быстро', added_at: '2026-06-22', elected_at: '2026-08-11', status: 'read' }),
  makeBook({ id: 4, title: 'Прошлый год', added_at: '2020-01-01', elected_at: '2025-03-01', status: 'read' }),
  makeBook({ id: 5, title: 'Вечно вторая' }),
  makeBook({ id: 6, title: 'Иногда вторая' }),
]

describe('longestWaits / fastestPick', () => {
  it('only counts books elected that year', () => {
    expect(longestWaits(books, 2026).map(w => [w.book.id, w.days])).toEqual([[1, 895], [2, 809]])
    expect(fastestPick(books, 2026)).toMatchObject({ book: { id: 3 }, days: 50 })
  })

  it('is empty for a year with no elections', () => {
    expect(longestWaits(books, 2030)).toEqual([])
    expect(fastestPick(books, 2030)).toBeNull()
  })
})

// Poll 10: 3 wins 6:3 out of 12 votes. Poll 11: 1 wins 4:3. Poll 12 went to a runoff (13).
const polls = [
  makePoll({ id: 10, date: '2026-03-01', winner_book_id: 3, total_voters: 12 }),
  makePoll({ id: 11, date: '2026-04-01', winner_book_id: 1, total_voters: 9 }),
  makePoll({ id: 12, date: '2026-05-01', winner_book_id: 2, total_voters: 16 }),
  makePoll({ id: 13, date: '2026-05-03', stage: 2, parent_poll_id: 12, winner_book_id: 2, total_voters: 10 }),
  makePoll({ id: 20, date: '2025-05-01', winner_book_id: 4, total_voters: 30 }),
]
const votes = [
  makeVote(1, 10, 3, 6), makeVote(2, 10, 5, 3), makeVote(3, 10, 6, 3),
  makeVote(4, 11, 1, 4), makeVote(5, 11, 5, 3), makeVote(6, 11, 6, 2),
  makeVote(7, 12, 2, 5), makeVote(8, 12, 1, 5), makeVote(9, 12, 5, 1),
  makeVote(10, 13, 2, 6), makeVote(11, 13, 1, 4),
  makeVote(12, 20, 4, 9), makeVote(13, 20, 5, 1),
]

describe('eternalSecond', () => {
  it('most first-round polls without a win, more votes breaking a tie', () => {
    // 5: three polls, 7 votes; 6: two polls
    expect(eternalSecond(books, polls, votes, 2026)).toEqual({ book: books[4], polls: 3 })
  })

  it('needs at least two polls', () => {
    expect(eternalSecond(books, polls, votes, 2025)).toBeNull()
  })
})

describe('landslide', () => {
  it('biggest first-round lead, skipping polls that needed a second round', () => {
    expect(landslide(polls, votes, 2026)).toEqual({ bookId: 3, votes: 6, runnerUp: 3, options: 3 })
  })
})

describe('loveHate', () => {
  it('the book both loved and hated by the most people', () => {
    const v = [
      makeAwardVote({ id: 1, year: 2024, book_id: 1, liked_votes: 5, disliked_votes: 3 }),
      makeAwardVote({ id: 2, year: 2024, book_id: 2, liked_votes: 2, disliked_votes: 5 }),
      makeAwardVote({ id: 3, year: 2024, book_id: 3, liked_votes: 8, disliked_votes: 0 }),
    ]
    expect(loveHate(v)?.book_id).toBe(1)
  })

  it('null without the anti-book question', () => {
    expect(loveHate([makeAwardVote({ id: 1, year: 2023, book_id: 1, liked_votes: 5 })])).toBeNull()
  })
})

describe('yearPollFacts', () => {
  it('counts the year\'s ballots, runoffs, votes and best turnout', () => {
    expect(yearPollFacts(polls, votes, 2026)).toEqual({ booksInPolls: 5, runoffs: 1, totalVotes: 42, peakVoters: 16 })
  })
})
