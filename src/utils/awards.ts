// "Книга года" / "Антикнига года" podiums
import type { AwardVote } from '@/types'

export interface AwardPlace {
  vote: AwardVote
  place: 2 | 3
  /** Shares the place with another book on the same score */
  shared: boolean
  /** Third place taken from stage I in a two-stage year: its stage-I vote count */
  stageOneVotes: number | null
}

/**
 * The "Книга года" podium below the winner: second and third place.
 * Places come from the decisive round (round 2 if there was one, else
 * stage I). A tie shares the place: two books tied for second are both
 * "second" and there's no third. If the runoff had fewer than three books,
 * third place goes to the best stage-I book that didn't make the runoff.
 * Shows at most two places (four cards, in a pathological tie).
 */
export function awardPodium(votes: AwardVote[]): AwardPlace[] {
  const twoStage = votes.some(v => v.round2_votes !== null)
  const score = (v: AwardVote) => (twoStage ? v.round2_votes : v.liked_votes) ?? 0
  const finalists = votes
    .filter(v => !v.is_winner && (!twoStage || v.round2_votes !== null))
    .sort((a, b) => score(b) - score(a))

  const result: AwardPlace[] = []
  let place = 2
  const take = (group: AwardVote[], stageOne: boolean) => {
    for (const vote of group.slice(0, 4 - result.length)) {
      result.push({ vote, place: place as 2 | 3, shared: group.length > 1, stageOneVotes: stageOne ? vote.liked_votes : null })
    }
    place += group.length
  }

  for (let i = 0; i < finalists.length && place <= 3; ) {
    const group = finalists.filter(v => score(v) === score(finalists[i]))
    take(group, false)
    i += group.length
  }

  if (twoStage && place === 3) {
    const rest = votes.filter(v => v.round2_votes === null).sort((a, b) => b.liked_votes - a.liked_votes)
    if (rest.length > 0) take(rest.filter(v => v.liked_votes === rest[0].liked_votes), true)
  }
  return result
}

export interface AntiAwardPlace {
  vote: AwardVote
  place: 1 | 2 | 3
  /** Shares the place with another book on the same score */
  shared: boolean
}

/**
 * The "Антикнига года" podium: the most-disliked books, places 1–3. There's
 * never a second round for the anti-award: books tied on dislikes share the
 * place. Groups are added while there's room for the whole group within
 * three cards, so a tie for first (two cards) isn't followed by another tie
 * (two more); the first group always shows, at most four cards.
 */
export function antiAwardPodium(votes: AwardVote[]): AntiAwardPlace[] {
  const pool = votes
    .filter(v => v.disliked_votes !== null)
    .map(v => ({ v, s: v.disliked_votes ?? 0 }))
    .sort((a, b) => b.s - a.s)

  const result: AntiAwardPlace[] = []
  let place = 1
  for (let i = 0; i < pool.length && place <= 3; ) {
    const group = pool.filter(x => x.s === pool[i].s)
    if (result.length > 0 && result.length + group.length > 3) return result
    for (const { v } of group.slice(0, 4 - result.length)) {
      result.push({ vote: v, place: place as 1 | 2 | 3, shared: group.length > 1 })
    }
    place += group.length
    i += group.length
  }
  return result
}

/** Book id → the year it won «Книга года», for the gold chip in lists. */
export function bookOfYearById(votes: AwardVote[]): Record<number, number> {
  return Object.fromEntries(votes.filter(v => v.is_winner).map(v => [v.book_id, v.year]))
}
