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

/** Total votes cast in a poll */
export function totalVotesForPoll(pollId: number, votes: PollVote[]): number {
  return votes.filter(v => v.poll_id === pollId).reduce((s, v) => s + v.votes_count, 0)
}

/** How many polls a book appeared in (raw poll count, may include both stages) */
export function pollAppearances(bookId: number, votes: PollVote[]): number {
  return new Set(votes.filter(v => v.book_id === bookId).map(v => v.poll_id)).size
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

/** Average votes a book received across all polls it appeared in */
export function avgVotesPerPoll(bookId: number, votes: PollVote[]): number {
  const relevant = votes.filter(v => v.book_id === bookId)
  if (!relevant.length) return 0
  return relevant.reduce((s, v) => s + v.votes_count, 0) / relevant.length
}

/** Top N books by total votes across all polls */
export function topBooksByVotes(
  books: Book[],
  votes: PollVote[],
  n = 10,
): Array<{ book: Book; totalVotes: number }> {
  return books
    .map(book => ({
      book,
      totalVotes: votes.filter(v => v.book_id === book.id).reduce((s, v) => s + v.votes_count, 0),
    }))
    .sort((a, b) => b.totalVotes - a.totalVotes)
    .slice(0, n)
}

/** Polls sorted chronologically */
export function sortedPolls(polls: Poll[]): Poll[] {
  return [...polls].sort((a, b) => a.date.localeCompare(b.date))
}

/** Unique voters per poll sorted chronologically, using poll.total_voters */
export function pollParticipationTimeline(
  polls: Poll[],
): Array<{ date: string; totalVoters: number; pollId: number }> {
  return sortedPolls(polls).map(p => ({
    pollId: p.id,
    date: p.date,
    totalVoters: p.total_voters ?? 0,
  }))
}

/** How many people usually vote: the median over first-round polls that have a count. */
export function medianVoters(polls: Poll[]): number | null {
  const xs = polls.filter(p => p.stage === 1 && p.total_voters != null).map(p => p.total_voters!).sort((a, b) => a - b)
  if (!xs.length) return null
  const mid = Math.floor(xs.length / 2)
  return xs.length % 2 ? xs[mid] : Math.round((xs[mid - 1] + xs[mid]) / 2)
}

/** Top N most-nominated books that never won */
export function mostNominatedUnelected(
  books: Book[],
  votes: PollVote[],
  n = 15,
): Array<{ book: Book; nominations: number }> {
  const unelected = books.filter(b => b.elected_poll_id === null)
  return unelected
    .map(book => ({ book, nominations: pollAppearances(book.id, votes) }))
    .filter(x => x.nominations > 0)
    .sort((a, b) => b.nominations - a.nominations)
    .slice(0, n)
}

/** Scatter data: per book, nominations vs total votes, won flag */
export function winRateScatterData(
  books: Book[],
  votes: PollVote[],
): Array<{ title: string; nominations: number; totalVotes: number; won: boolean }> {
  return books
    .map(book => ({
      title: book.title,
      nominations: pollAppearances(book.id, votes),
      totalVotes: votes.filter(v => v.book_id === book.id).reduce((s, v) => s + v.votes_count, 0),
      won: book.elected_poll_id !== null,
    }))
    .filter(x => x.nominations > 0)
    .sort((a, b) => b.nominations - a.nominations)
}

/** Votes for a specific poll as pie slices */
export function votesForPoll(
  pollId: number,
  votes: PollVote[],
  bookById: Record<number, Book>,
): Array<{ name: string; value: number }> {
  return votes
    .filter(v => v.poll_id === pollId)
    .sort((a, b) => b.votes_count - a.votes_count)
    .map(v => ({ name: bookById[v.book_id]?.title ?? `#${v.book_id}`, value: v.votes_count }))
}

/** Competitiveness of each poll: ratio of 2nd-place to 1st-place votes (0–100) */
export function pollCompetitivenessData(
  polls: Poll[],
  votes: PollVote[],
): Array<{ date: string; ratio: number; pollId: number }> {
  return sortedPolls(polls).map(p => {
    const sorted = votes
      .filter(v => v.poll_id === p.id)
      .sort((a, b) => b.votes_count - a.votes_count)
    const first = sorted[0]?.votes_count ?? 0
    const second = sorted[1]?.votes_count ?? 0
    return { pollId: p.id, date: p.date, ratio: first > 0 ? Math.round((second / first) * 100) : 0 }
  })
}

/** How many polls reached each stage depth */
export function stageDepthDistribution(
  polls: Poll[],
): Array<{ label: string; value: number }> {
  const stage2 = polls.filter(p => p.stage === 2).length
  const stage1 = polls.filter(p => p.stage === 1).length - stage2
  return [
    { label: '1 этап', value: stage1 },
    { label: '2 этапа', value: stage2 },
  ]
}

/** Sankey data: book nomination journey (nominated → outcome) */
export function sankeyNominationData(
  books: Book[],
  votes: PollVote[],
  polls: Poll[],
): { nodes: Array<{ name: string }>; links: Array<{ source: number; target: number; value: number }> } {
  const runoffPollIds = new Set(polls.filter(p => p.stage === 2).map(p => p.id))
  const runoffBookIds = new Set(votes.filter(v => runoffPollIds.has(v.poll_id)).map(v => v.book_id))

  let wonStage1 = 0, reachedRunoff = 0, wonRunoff = 0, neverWon = 0

  for (const book of books) {
    const appeared = pollAppearances(book.id, votes) > 0
    if (!appeared) continue
    if (book.elected_poll_id !== null) {
      if (runoffPollIds.has(book.elected_poll_id)) wonRunoff++
      else wonStage1++
    } else if (runoffBookIds.has(book.id)) {
      reachedRunoff++
    } else {
      neverWon++
    }
  }

  const nodes = [
    { name: 'Номинированы' },       // 0
    { name: 'Победа (1 этап)' },    // 1
    { name: 'В финал' },            // 2
    { name: 'Победа (финал)' },     // 3
    { name: 'Не победили' },        // 4
  ]
  const links = [
    { source: 0, target: 1, value: wonStage1 },
    { source: 0, target: 2, value: reachedRunoff + wonRunoff },
    { source: 0, target: 4, value: neverWon },
    { source: 2, target: 3, value: wonRunoff },
    { source: 2, target: 4, value: reachedRunoff },
  ].filter(l => l.value > 0)
  return { nodes, links }
}

/** Winner votes vs max votes per poll — predictability */
export function pollPredictabilityData(
  polls: Poll[],
  votes: PollVote[],
  bookById: Record<number, Book>,
): Array<{ date: string; winnerVotes: number; maxVotes: number; winner: string }> {
  return sortedPolls(polls)
    .filter(p => p.winner_book_id !== null)
    .map(p => {
      const pollV = votes.filter(v => v.poll_id === p.id).sort((a, b) => b.votes_count - a.votes_count)
      const maxVotes = pollV[0]?.votes_count ?? 0
      const winnerVotes = pollV.find(v => v.book_id === p.winner_book_id)?.votes_count ?? 0
      return {
        date: p.date,
        winnerVotes,
        maxVotes,
        winner: bookById[p.winner_book_id!]?.title ?? '',
      }
    })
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

/** Days between consecutive polls for gap analysis */
export function pollGapTimeline(polls: Poll[]): Array<{ date: string; gap: number }> {
  const sorted = sortedPolls(polls)
  return sorted.slice(1).map((p, i) => ({
    date: p.date,
    gap: Math.round(
      (new Date(p.date).getTime() - new Date(sorted[i].date).getTime()) / 86_400_000,
    ),
  }))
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
      if (b.status !== 'read' || b.elected_poll_id == null || !b.added_at || !sessions.has(b.id)) return false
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
