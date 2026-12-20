// Polls: votes, stages, runner-ups, and how books fared on the ballot
import type { Book, Poll, PollVote } from '@/types'
import type { VoteEntry } from '@/components/layout/VoteBarList'

export function pollVotesToEntries(
  votes: PollVote[],
  bookById: Record<number, Book>,
  authorById: Record<number, string>,
): VoteEntry[] {
  return votes.map(v => {
    const book = bookById[v.book_id]
    const author = book?.author_id != null ? authorById[book.author_id] : null
    const title = book ? `«${book.title}»${author ? `, ${author}` : ''}` : `#${v.book_id}`
    return { key: v.book_id, title, value: v.votes_count, href: `/books/${v.book_id}` }
  })
}

/**
 * How many stage-1 polls a book appeared in.
 */
export function pollRootAppearances(bookId: number, votes: PollVote[], polls: Poll[]): number {
  const pollById = Object.fromEntries(polls.map(p => [p.id, p]))
  const pollIds = new Set<number>()
  for (const v of votes) {
    if (v.book_id !== bookId) continue
    const poll = pollById[v.poll_id]
    if (!poll || poll.parent_poll_id !== null) continue
    pollIds.add(poll.id)
  }
  return pollIds.size
}

/** Polls sorted chronologically */
export function sortedPolls(polls: Poll[]): Poll[] {
  return [...polls].sort((a, b) => a.date.localeCompare(b.date))
}

export interface PollSession {
  stage1: Poll
  stage2: Poll | null
}

/** Polls grouped into sessions (a first round plus its runoff, if any), oldest first */
export function pollSessions(polls: Poll[]): PollSession[] {
  const runoffByParent = new Map<number, Poll>()
  for (const p of polls) if (p.parent_poll_id != null) runoffByParent.set(p.parent_poll_id, p)
  return sortedPolls(polls.filter(p => p.parent_poll_id == null))
    .map(stage1 => ({ stage1, stage2: runoffByParent.get(stage1.id) ?? null }))
}

/**
 * How many people took part in a session. Telegram only gives each round's
 * own count and we can't match voters across rounds, so it's the larger of
 * the two; null if neither round has a count.
 */
export function sessionVoters({ stage1, stage2 }: PollSession): number | null {
  const counts = [stage1.total_voters, stage2?.total_voters].filter((n): n is number => n != null)
  return counts.length ? Math.max(...counts) : null
}

/** Voters per poll session (see sessionVoters), sorted chronologically */
export function pollParticipationTimeline(
  polls: Poll[],
): Array<{ date: string; totalVoters: number; pollId: number }> {
  return pollSessions(polls).map(s => ({
    pollId: s.stage1.id,
    date: s.stage1.date,
    totalVoters: sessionVoters(s) ?? 0,
  }))
}

/** How many people usually vote: the median over sessions that have a count. */
export function medianVoters(polls: Poll[]): number | null {
  const xs = pollSessions(polls).map(sessionVoters).filter((n): n is number => n != null).sort((a, b) => a - b)
  if (!xs.length) return null
  const mid = Math.floor(xs.length / 2)
  return xs.length % 2 ? xs[mid] : Math.round((xs[mid - 1] + xs[mid]) / 2)
}

/** Top N books by runner-up count (2nd place finishes) */
export function topRunnerUps(
  books: Book[],
  polls: Poll[],
  votes: PollVote[],
  n = 10,
  onlyToRead = false,
): Array<{ book: Book; count: number }> {
  const bookById = Object.fromEntries(books.map(b => [b.id, b]))
  const runoffByParent = Object.fromEntries(
    polls
      .filter(p => p.stage === 2 && p.parent_poll_id != null)
      .map(p => [p.parent_poll_id!, p])
  )

  const counts: Record<number, number> = {}

  for (const poll of polls.filter(p => p.stage === 1)) {
    const runoff = runoffByParent[poll.id]
    if (runoff) {
      const runoffVotes = votes.filter(v => v.poll_id === runoff.id)
      for (const v of runoffVotes) {
        if (v.book_id !== runoff.winner_book_id)
          counts[v.book_id] = (counts[v.book_id] ?? 0) + 1
      }
    } else {
      const sorted = votes.filter(v => v.poll_id === poll.id).sort((a, b) => b.votes_count - a.votes_count)
      if (sorted.length < 2) continue
      const secondScore = sorted[1].votes_count
      for (const v of sorted.slice(1)) {
        if (v.votes_count === secondScore)
          counts[v.book_id] = (counts[v.book_id] ?? 0) + 1
      }
    }
  }

  return Object.entries(counts)
    .map(([id, count]) => ({ book: bookById[Number(id)], count }))
    .filter(x => x.book != null)
    .filter(x => !onlyToRead || x.book.status === 'to_read')
    .sort((a, b) => b.count - a.count)
    .slice(0, n)
}

/** Per book: the poll sessions it was on the ballot in (a runoff folds into its stage 1) and the latest one's date */
function pollSessionsByBook(polls: Poll[], votes: PollVote[]): Map<number, { sessions: Set<number>; last: string }> {
  const pollById = new Map(polls.map(p => [p.id, p]))
  const out = new Map<number, { sessions: Set<number>; last: string }>()
  for (const v of votes) {
    const poll = pollById.get(v.poll_id)
    if (!poll) continue
    const entry = out.get(v.book_id) ?? { sessions: new Set<number>(), last: '' }
    entry.sessions.add(poll.parent_poll_id ?? poll.id)
    if (poll.date > entry.last) entry.last = poll.date
    out.set(v.book_id, entry)
  }
  return out
}

/**
 * «Погнали»: books that went into the very next poll after being added and won it, newest first.
 * "Next poll" = the first stage-1 poll dated on or after added_at; the book must have been
 * elected in that session (directly or via its runoff).
 */
export function luckyBooks(
  books: Book[], polls: Poll[], votes: PollVote[],
): Book[] {
  const sessions = pollSessionsByBook(polls, votes)
  const pollById = new Map(polls.map(p => [p.id, p]))
  const stage1 = polls.filter(p => p.parent_poll_id == null).sort((a, b) => a.date.localeCompare(b.date))
  return books
    .filter(b => {
      // a 'tiebreak' book links its tied poll, but nobody won that one
      if (b.status !== 'read' || b.elected_poll_id == null || b.elected_method === 'tiebreak' || !b.added_at || !sessions.has(b.id)) return false
      const next = stage1.find(p => p.date >= b.added_at!)
      const won = pollById.get(b.elected_poll_id)
      return next != null && won != null && (won.parent_poll_id ?? won.id) === next.id
    })
    .sort((a, b) => (b.elected_at ?? '').localeCompare(a.elected_at ?? ''))
}

/** «Хромая судьба»: never-elected books with the most poll sessions behind them */
export function unluckyBooks(
  books: Book[], polls: Poll[], votes: PollVote[], n = 8,
): Array<{ book: Book; lost: number }> {
  const sessions = pollSessionsByBook(polls, votes)
  return books
    .filter(book => book.status !== 'read' && book.elected_poll_id == null)
    .map(book => ({ book, lost: sessions.get(book.id)?.sessions.size ?? 0 }))
    .filter(x => x.lost > 0)
    .sort((a, b) => b.lost - a.lost || a.book.title.localeCompare(b.book.title, 'ru'))
    .slice(0, n)
}

/** «Погребённый великан»: to_read books longest out of polls — since their last poll, or since added if never polled */
export function buriedBooks(
  books: Book[], polls: Poll[], votes: PollVote[], n = 8,
): Array<{ book: Book; since: string; everPolled: boolean }> {
  const sessions = pollSessionsByBook(polls, votes)
  return books
    .filter(b => b.status === 'to_read')
    .map(book => {
      const last = sessions.get(book.id)?.last
      return { book, since: last ?? book.added_at ?? '', everPolled: last != null }
    })
    .filter(x => x.since !== '')
    .sort((a, b) => a.since.localeCompare(b.since))
    .slice(0, n)
}
