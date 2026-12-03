// Shared fixtures for the utils tests
import type { Book, Poll, PollVote, AwardVote } from '@/types'

export function makeBook(overrides: Partial<Book> & { id: number; title: string }): Book {
  return {
    author_id: null,
    country: null,
    added_by_member_id: null,
    added_at: null,
    status: 'to_read',
    elected_poll_id: null,
    elected_at: null,
    ...overrides,
  }
}

export function makePoll(overrides: Partial<Poll> & { id: number; date: string }): Poll {
  return {
    parent_poll_id: null,
    stage: 1,
    winner_book_id: null,
    total_voters: null,
    ...overrides,
  }
}

export function makeVote(id: number, poll_id: number, book_id: number, votes_count: number): PollVote {
  return { id, poll_id, book_id, votes_count }
}

export function makeAwardVote(overrides: Partial<AwardVote> & { id: number; year: number; book_id: number }): AwardVote {
  return { liked_votes: 0, disliked_votes: null, round2_votes: null, is_winner: false, ...overrides }
}
