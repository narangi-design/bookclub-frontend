// The year's playful nominations and facts (shown under the award on the
// results pages): computed from the year's polls and award votes
import type { AwardVote, Book, Poll, PollVote } from '@/types'
import { year as yearOf } from './common'

const DAY_MS = 86_400_000

function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / DAY_MS)
}

/** Books elected in `year`, with how long each waited between being added and elected */
function electedWithWait(books: Book[], year: number): Array<{ book: Book; days: number }> {
  return books
    .filter(b => b.elected_at && b.added_at && yearOf(b.elected_at) === String(year))
    .map(b => ({ book: b, days: daysBetween(b.added_at!, b.elected_at!) }))
}

/** «Самое долгое ожидание»: the year's elected books that waited longest, longest first */
export function longestWaits(books: Book[], year: number, count = 2): Array<{ book: Book; days: number }> {
  return electedWithWait(books, year).sort((a, b) => b.days - a.days).slice(0, count)
}

/** «Самый быстрый выбор»: the year's elected book that waited least */
export function fastestPick(books: Book[], year: number): { book: Book; days: number } | null {
  return electedWithWait(books, year).sort((a, b) => a.days - b.days)[0] ?? null
}

const pollsOfYear = (polls: Poll[], year: number) => polls.filter(p => yearOf(p.date) === String(year))

/**
 * «Вечно вторая»: the book in the most of the year's first-round polls that
 * won none of them and wasn't elected that year (at least two polls; more
 * votes in total breaks a tie)
 */
export function eternalSecond(
  books: Book[], polls: Poll[], votes: PollVote[], year: number,
): { book: Book; polls: number } | null {
  const yearPolls = pollsOfYear(polls, year)
  const firstRounds = new Set(yearPolls.filter(p => p.stage === 1).map(p => p.id))
  const winners = new Set(yearPolls.map(p => p.winner_book_id))
  const stats = new Map<number, { polls: number; votes: number }>()
  for (const v of votes) {
    if (!firstRounds.has(v.poll_id) || winners.has(v.book_id)) continue
    const s = stats.get(v.book_id) ?? { polls: 0, votes: 0 }
    s.polls += 1
    s.votes += v.votes_count
    stats.set(v.book_id, s)
  }
  const bookById = new Map(books.map(b => [b.id, b]))
  const best = [...stats.entries()]
    .filter(([id, s]) => {
      const b = bookById.get(id)
      return s.polls >= 2 && b && !(b.elected_at && yearOf(b.elected_at) === String(year))
    })
    .sort(([, a], [, b]) => b.polls - a.polls || b.votes - a.votes)[0]
  return best ? { book: bookById.get(best[0])!, polls: best[1].polls } : null
}

/**
 * «Единодушие»: the year's first-round win (no second round needed) with
 * the biggest lead — winner's votes over the runner-up's, then the
 * winner's share of all votes
 */
export function landslide(
  polls: Poll[], votes: PollVote[], year: number,
): { bookId: number; votes: number; runnerUp: number; options: number } | null {
  const yearPolls = pollsOfYear(polls, year)
  const hasRunoff = new Set(yearPolls.map(p => p.parent_poll_id))
  const wins = yearPolls
    .filter(p => p.stage === 1 && p.winner_book_id != null && !hasRunoff.has(p.id))
    .map(p => {
      const rows = votes.filter(v => v.poll_id === p.id)
      const won = rows.find(v => v.book_id === p.winner_book_id)?.votes_count ?? 0
      const runnerUp = Math.max(0, ...rows.filter(v => v.book_id !== p.winner_book_id).map(v => v.votes_count))
      const total = rows.reduce((s, v) => s + v.votes_count, 0)
      return { bookId: p.winner_book_id!, votes: won, runnerUp, options: rows.length, share: total ? won / total : 0 }
    })
    .filter(w => w.votes > 0)
  const ratio = (w: { votes: number; runnerUp: number }) => (w.runnerUp ? w.votes / w.runnerUp : Infinity)
  const best = wins.sort((a, b) => ratio(b) - ratio(a) || b.share - a.share)[0]
  return best ? { bookId: best.bookId, votes: best.votes, runnerUp: best.runnerUp, options: best.options } : null
}

/**
 * «Любовь и ненависть»: the book picked both as a favorite and as the
 * anti-book by the most people (the smaller of the two counts; more picks
 * in total breaks a tie). null for a year without the anti-book question.
 */
export function loveHate(awardVotes: AwardVote[]): AwardVote | null {
  const both = awardVotes.filter(v => v.liked_votes > 0 && (v.disliked_votes ?? 0) > 0)
  const min = (v: AwardVote) => Math.min(v.liked_votes, v.disliked_votes!)
  return both.sort((a, b) => min(b) - min(a) || (b.liked_votes + b.disliked_votes!) - (a.liked_votes + a.disliked_votes!))[0] ?? null
}

/** The year's poll numbers: distinct books on the ballots, second rounds, votes cast, best turnout */
export function yearPollFacts(polls: Poll[], votes: PollVote[], year: number) {
  const yearPolls = pollsOfYear(polls, year)
  const ids = new Set(yearPolls.map(p => p.id))
  const yearVotes = votes.filter(v => ids.has(v.poll_id))
  return {
    booksInPolls: new Set(yearVotes.map(v => v.book_id)).size,
    runoffs: yearPolls.filter(p => p.stage === 2).length,
    totalVotes: yearVotes.reduce((s, v) => s + v.votes_count, 0),
    peakVoters: Math.max(0, ...yearPolls.map(p => p.total_voters ?? 0)),
  }
}
