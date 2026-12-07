// Books: per-year/month/country breakdowns, time to election, a book's history
import type { Book, Poll, PollVote, AwardVote, AwardEvent, BookHistoryEvent } from '@/types'
import { groupBy, year } from './common'
import { pollAppearances, avgVotesPerPoll, topBooksByVotes } from './polls'

/** Books grouped by the year they were added */
export function booksByYear(books: Book[]): Record<string, Book[]> {
  return groupBy(books.filter(b => b.added_at), b => year(b.added_at!))
}

/** Books elected per year */
export function electedByYear(books: Book[]): Record<string, Book[]> {
  return groupBy(books.filter(b => b.elected_at), b => year(b.elected_at!))
}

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

  dated.sort((a, b) => (a.sortDate < b.sortDate ? 1 : a.sortDate > b.sortDate ? -1 : 0))
  const events = dated.map(d => d.event)

  if (book.status === 'removed') {
    events.unshift({ type: 'removed' })
  }

  events.push({ type: 'added', date: book.added_at, added_by_member_id: book.added_by_member_id })

  return events
}

/** Country distribution among all books */
export function countryDistribution(books: Book[]): Array<{ country: string; count: number }> {
  const counts: Record<string, number> = {}
  for (const b of books) {
    if (b.country) counts[b.country] = (counts[b.country] ?? 0) + 1
  }
  return Object.entries(counts)
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count)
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

/** Books grouped by year added, broken down by final status — for stacked area */
export function booksAddedByYearStatus(
  books: Book[],
): Array<{ year: string; read: number; to_read: number; removed: number }> {
  const map: Record<string, { read: number; to_read: number; removed: number }> = {}
  for (const b of books) {
    if (!b.added_at) continue
    const yr = b.added_at.slice(0, 4)
    if (!map[yr]) map[yr] = { read: 0, to_read: 0, removed: 0 }
    map[yr][b.status]++
  }
  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([year, v]) => ({ year, ...v }))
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

/** Fastest and slowest wins by days from added_at to elected_at */
export function fastestAndSlowestWins(
  books: Book[],
  n = 5,
): { fastest: Array<{ book: Book; days: number }>; slowest: Array<{ book: Book; days: number }> } {
  const withDays = books
    .filter(b => b.status === 'read' && b.added_at && b.elected_at)
    .map(b => ({
      book: b,
      days: Math.round(
        (new Date(b.elected_at!).getTime() - new Date(b.added_at!).getTime()) / 86_400_000,
      ),
    }))
    .sort((a, b) => a.days - b.days)
  return {
    fastest: withDays.slice(0, n),
    slowest: [...withDays].reverse().slice(0, n),
  }
}

/** Treemap data: books grouped by country, leaf size = total votes */
export function treemapBookData(
  books: Book[],
  votes: PollVote[],
): Array<{ name: string; children: Array<{ name: string; size: number; fullTitle: string }> }> {
  const byCountry: Record<string, Array<{ name: string; size: number; fullTitle: string }>> = {}
  for (const book of books) {
    const country = book.country ?? 'Другое'
    const totalVotes = votes.filter(v => v.book_id === book.id).reduce((s, v) => s + v.votes_count, 0)
    if (totalVotes === 0) continue
    ;(byCountry[country] ??= []).push({
      name: book.title.slice(0, 20),
      fullTitle: book.title,
      size: totalVotes,
    })
  }
  return Object.entries(byCountry)
    .map(([name, children]) => ({ name, children }))
    .sort((a, b) => b.children.reduce((s, c) => s + c.size, 0) - a.children.reduce((s, c) => s + c.size, 0))
}

/** Radar data: top N books across 4 normalised dimensions */
export function radarTopBooksData(
  books: Book[],
  votes: PollVote[],
  n = 6,
): Array<{ subject: string; [bookTitle: string]: number | string }> {
  const top = topBooksByVotes(books, votes, n)
  const maxVotes    = top[0]?.totalVotes ?? 1
  const maxNom      = Math.max(...top.map(x => pollAppearances(x.book.id, votes)))
  const maxAvg      = Math.max(...top.map(x => avgVotesPerPoll(x.book.id, votes)))

  const subjects = ['Всего голосов', 'Номинаций', 'Сред. голосов', 'Победитель']
  return subjects.map(subject => {
    const row: { subject: string; [k: string]: number | string } = { subject }
    for (const { book, totalVotes } of top) {
      const shortTitle = book.title.slice(0, 16)
      if (subject === 'Всего голосов')  row[shortTitle] = Math.round((totalVotes / maxVotes) * 100)
      if (subject === 'Номинаций')      row[shortTitle] = Math.round((pollAppearances(book.id, votes) / maxNom) * 100)
      if (subject === 'Сред. голосов')  row[shortTitle] = Math.round((avgVotesPerPoll(book.id, votes) / maxAvg) * 100)
      if (subject === 'Победитель')     row[shortTitle] = book.elected_poll_id !== null ? 100 : 0
    }
    return row
  })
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
