import { describe, it, expect } from 'vitest'
import { awardPodium, antiAwardPodium, bookOfYearById } from './awards'
import type { AwardVote } from '@/types'

describe('awardPodium', () => {
  const v = (book_id: number, liked: number, round2: number | null = null, is_winner = false): AwardVote => ({
    id: book_id, year: 2026, book_id, liked_votes: liked, disliked_votes: null,
    round2_votes: round2, is_winner,
  })
  const summary = (votes: AwardVote[]) =>
    awardPodium(votes).map(p => [p.vote.book_id, p.place, p.shared, p.stageOneVotes])

  it('one stage: next two by votes', () => {
    expect(summary([v(1, 8, null, true), v(2, 7), v(3, 5), v(4, 4)])).toEqual([[2, 2, false, null], [3, 3, false, null]])
  })

  it('a tie for second is shared and leaves no third', () => {
    expect(summary([v(1, 6, null, true), v(2, 4), v(3, 4), v(4, 3)])).toEqual([[2, 2, true, null], [3, 2, true, null]])
  })

  it('a tie for third is shared', () => {
    expect(summary([v(1, 8, null, true), v(2, 7), v(3, 4), v(4, 4), v(5, 3)]))
      .toEqual([[2, 2, false, null], [3, 3, true, null], [4, 3, true, null]])
  })

  it('two stages: places come from the runoff', () => {
    expect(summary([v(1, 5, 7, true), v(2, 5, 5), v(3, 5, 4), v(4, 5, 3), v(5, 4)]))
      .toEqual([[2, 2, false, null], [3, 3, false, null]])
  })

  it('a two-book runoff takes third from stage I', () => {
    expect(summary([v(1, 7, 5, true), v(2, 7, 3), v(3, 4), v(4, 3)])).toEqual([[2, 2, false, null], [3, 3, false, 4]])
  })

  it('never shows more than four cards', () => {
    expect(awardPodium([v(1, 9, null, true), ...[2, 3, 4, 5, 6].map(id => v(id, 2))])).toHaveLength(4)
  })
})

describe('antiAwardPodium', () => {
  const v = (book_id: number, disliked: number | null): AwardVote => ({
    id: book_id, year: 2026, book_id, liked_votes: 0, disliked_votes: disliked,
    round2_votes: null, is_winner: false,
  })
  const summary = (votes: AwardVote[]) => antiAwardPodium(votes).map(p => [p.vote.book_id, p.place, p.shared])

  it('top three by dislikes', () => {
    expect(summary([v(1, 7), v(2, 5), v(3, 4), v(4, 3)])).toEqual([[1, 1, false], [2, 2, false], [3, 3, false]])
  })

  it('a tie for first is shared and not followed by another tie', () => {
    expect(summary([v(1, 5), v(2, 5), v(3, 3), v(4, 3), v(5, 2)])).toEqual([[1, 1, true], [2, 1, true]])
  })

  it('a tie for first is followed by a single third place', () => {
    expect(summary([v(1, 5), v(2, 5), v(3, 3), v(4, 2)])).toEqual([[1, 1, true], [2, 1, true], [3, 3, false]])
  })

  it('ignores years without the anti-award question', () => {
    expect(antiAwardPodium([v(1, null), v(2, null)])).toEqual([])
  })
})

describe('bookOfYearById', () => {
  it('maps each year\'s winner to its year', () => {
    const v = (id: number, year: number, is_winner: boolean): AwardVote => ({
      id, year, book_id: id, liked_votes: 1, disliked_votes: null, round2_votes: null, is_winner,
    })
    expect(bookOfYearById([v(52, 2023, true), v(53, 2023, false), v(91, 2024, true)])).toEqual({ 52: 2023, 91: 2024 })
  })
})
