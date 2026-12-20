// Books: per-year/month/country breakdowns, time to election, a book's history
import type { ChipTone } from '@/components/ui/Chip'
import type { Book, Poll, PollVote, AwardVote, AwardEvent, BookHistoryEvent } from '@/types'

/**
 * Full history of a book in the club, newest event first: removal (if any) →
 * award wins → every poll session it got votes in (stage 1 + stage-2 runoff
 * merged into one point, newest session first) → when it was added.
 *
 * Built entirely from data the caller already has cached (no book-specific
 * fetch) — poll_book_options isn't used since it only covers the ~15 most
 * recent polls; poll_votes has the full history and is what pollRootAppearances()
 * above already relies on.
 */
export function buildBookHistory(
  book: Book,
  polls: Poll[],
  pollVotes: PollVote[],
  awardVotes: AwardVote[],
  awardEvents: AwardEvent[],
): BookHistoryEvent[] {
  const pollById = Object.fromEntries(polls.map(p => [p.id, p]))
  const awardEventByYear = Object.fromEntries(awardEvents.map(e => [e.year, e]))

  const rootIds = new Set<number>()
  for (const v of pollVotes) {
    if (v.book_id !== book.id) continue
    const poll = pollById[v.poll_id]
    if (!poll) continue
    rootIds.add(poll.parent_poll_id ?? poll.id)
  }

  const dated: Array<{ event: BookHistoryEvent; sortDate: string }> = []

  for (const rootId of rootIds) {
    const stage1 = pollById[rootId]
    if (!stage1) continue
    const stage2 = polls.find(p => p.parent_poll_id === rootId) ?? null

    const pollIds = [stage1.id, ...(stage2 ? [stage2.id] : [])]
    const votes = pollVotes.filter(v => pollIds.includes(v.poll_id))
    const isWin = stage1.winner_book_id === book.id || (stage2 != null && stage2.winner_book_id === book.id)

    dated.push({
      event: { type: 'poll', session_id: rootId, date: stage1.date, is_win: isWin, stage1, stage2, votes },
      sortDate: stage1.date,
    })
  }

  for (const av of awardVotes) {
    if (av.book_id !== book.id || !av.is_winner) continue
    dated.push({
      event: {
        type: 'award',
        year: av.year,
        liked_votes: av.liked_votes,
        disliked_votes: av.disliked_votes,
        round2_votes: av.round2_votes,
        total_voters: awardEventByYear[av.year]?.total_voters ?? null,
      },
      // No exact date exists for award results, only the year — approximate
      // with year-end so it sorts after that year's reading polls.
      sortDate: `${av.year}-12-31`,
    })
  }

  const chosen = chosenWithoutPoll(book)
  if (chosen) {
    // first in, so the stable sort keeps it above a poll of the same day (the tie it settled)
    dated.unshift({ event: { type: 'chosen', date: book.elected_at!, method: chosen }, sortDate: book.elected_at! })
  }

  dated.sort((a, b) => (a.sortDate < b.sortDate ? 1 : a.sortDate > b.sortDate ? -1 : 0))
  const events = dated.map(d => d.event)

  if (book.status === 'removed') {
    events.unshift({ type: 'removed' })
  }

  events.push({ type: 'added', date: book.added_at, added_by_member_id: book.added_by_member_id })

  return events
}

/** How a book chosen without a poll win was chosen — null for a poll winner
 *  (and a book not chosen at all). */
export function chosenWithoutPoll(book: Book): 'decision' | 'tiebreak' | null {
  if (!book.elected_at) return null
  return book.elected_method === 'decision' || book.elected_method === 'tiebreak' ? book.elected_method : null
}

/** The words for it: `full` in the book's history and the polls table,
 *  `short` after «Выбрана» (the формуляр's stamp, the book page). */
export const CHOSEN_LABEL: Record<'decision' | 'tiebreak', { full: string; short: string }> = {
  decision: { full: 'Выбор вне очереди', short: 'вне очереди' },
  tiebreak: { full: 'Выбор после ничьей', short: 'после ничьей' },
}

/** Books added grouped by YYYY-MM for timeline */
export function booksAddedByMonth(books: Book[]): Array<{ month: string; count: number }> {
  const counts: Record<string, number> = {}
  for (const b of books) {
    if (b.added_at) {
      const m = b.added_at.slice(0, 7)
      counts[m] = (counts[m] ?? 0) + 1
    }
  }
  return Object.entries(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }))
}

/** Average days between added_at and elected_at for read books */
export function avgDaysToElect(books: Book[]): number {
  const diffs = books
    .filter(b => b.status === 'read' && b.added_at && b.elected_at)
    .map(b => (new Date(b.elected_at!).getTime() - new Date(b.added_at!).getTime()) / 86_400_000)
  if (!diffs.length) return 0
  return Math.round(diffs.reduce((s, d) => s + d, 0) / diffs.length)
}

/** Median days between added_at and elected_at for read books */
export function medianDaysToElect(books: Book[]): number {
  const diffs = books
    .filter(b => b.status === 'read' && b.added_at && b.elected_at)
    .map(b => (new Date(b.elected_at!).getTime() - new Date(b.added_at!).getTime()) / 86_400_000)
    .sort((a, b) => a - b)
  if (!diffs.length) return 0
  const mid = Math.floor(diffs.length / 2)
  return Math.round(diffs.length % 2 === 0 ? (diffs[mid - 1] + diffs[mid]) / 2 : diffs[mid])
}

/** The first book the club ever chose — when the reading started. */
export function firstElectedAt(books: Book[]): string | null {
  return books.map(b => b.elected_at).filter((d): d is string => !!d).sort()[0] ?? null
}

/**
 * How many years the queue would last at the club's pace so far: books
 * waiting ÷ books read per year (since the first one was chosen). Rounded,
 * at least 1. Null when there's nothing to measure the pace by.
 */
export function queueYears(books: Book[], now: Date = new Date()): number | null {
  const first = firstElectedAt(books)
  const read = books.filter(b => b.status === 'read' && b.elected_at).length
  const waiting = books.filter(b => b.status === 'to_read').length
  if (!first || read === 0) return null
  const years = (now.getTime() - new Date(first).getTime()) / (365.25 * 86_400_000)
  if (years <= 0) return null
  return Math.max(1, Math.round(waiting / (read / years)))
}

/** When the earliest of these books was added to the list. */
export function firstAddedAt(books: Book[]): string | null {
  return books.map(b => b.added_at).filter((d): d is string => !!d).sort()[0] ?? null
}

/** One book's status as its chip says it: label and tone («Прочитана», read) */
export const BOOK_STATUS: Record<Book['status'], [string, ChipTone]> = {
  read: ['Прочитана', 'read'],
  to_read: ['В очереди', 'queue'],
  removed: ['Выбыла', 'removed'],
}
