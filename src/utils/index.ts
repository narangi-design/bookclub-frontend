import type { Book, Poll, PollVote, Member, AwardVote, AwardEvent, BookHistoryEvent, TelegramEntity } from '@/types'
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

export function memberName(m: Pick<Member, 'telegram_username' | 'telegram_fullname'>): string {
  return m.telegram_username ?? m.telegram_fullname
}

/** Group an array by a string key */
export function groupBy<T>(items: T[], key: (item: T) => string): Record<string, T[]> {
  return items.reduce<Record<string, T[]>>((acc, item) => {
    const k = key(item)
    ;(acc[k] ??= []).push(item)
    return acc
  }, {})
}


export function formatDate(iso: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric', month: 'short', year: 'numeric',
  }).format(new Date(iso))
}

/** Extract year from an ISO date string */
export function year(date: string): string {
  return date.slice(0, 4)
}

/** Books grouped by the year they were added */
export function booksByYear(books: Book[]): Record<string, Book[]> {
  return groupBy(books.filter(b => b.added_at), b => year(b.added_at!))
}

/** Books elected per year */
export function electedByYear(books: Book[]): Record<string, Book[]> {
  return groupBy(books.filter(b => b.elected_at), b => year(b.elected_at!))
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

/** Per-member book counts */
export function booksByMember(
  books: Book[],
  members: Array<{ id: number; telegram_username?: string | null; telegram_fullname: string }>,
): Array<{ name: string; count: number }> {
  const counts: Record<number, number> = {}
  for (const b of books) {
    if (b.added_by_member_id != null)
      counts[b.added_by_member_id] = (counts[b.added_by_member_id] ?? 0) + 1
  }
  return members
    .map(m => ({ name: memberName(m), count: counts[m.id] ?? 0 }))
    .filter(m => m.count > 0)
    .sort((a, b) => b.count - a.count)
}

/** Per-member nominated vs elected counts, only members with ≥1 elected book */
export function memberActivityData(
  books: Book[],
  members: Array<{ id: number; telegram_username?: string | null; telegram_fullname: string }>,
): Array<{ name: string; nominated: number; elected: number }> {
  const nominated: Record<number, number> = {}
  const elected: Record<number, number> = {}
  for (const b of books) {
    if (b.added_by_member_id == null) continue
    nominated[b.added_by_member_id] = (nominated[b.added_by_member_id] ?? 0) + 1
    if (b.status === 'read')
      elected[b.added_by_member_id] = (elected[b.added_by_member_id] ?? 0) + 1
  }
  return members
    .map(m => ({ name: memberName(m), nominated: nominated[m.id] ?? 0, elected: elected[m.id] ?? 0 }))
    .filter(m => m.elected > 0)
    .sort((a, b) => b.nominated - a.nominated)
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

/** Sunburst data: members → their books (leaf value = 1) */
export function sunburstMemberData(
  books: Book[],
  members: Member[],
): { name: string; children: Array<{ name: string; children: Array<{ name: string; value: number }> }> } {
  return {
    name: 'Все книги',
    children: members
      .map(m => {
        const memberBooks = books.filter(b => b.added_by_member_id === m.id)
        if (!memberBooks.length) return null
        return {
          name: memberName(m),
          children: memberBooks.map(b => ({ name: b.title.slice(0, 18), value: 1 })),
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.children.length - a.children.length),
  }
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


// ─── Telegram-formatted text (recommendations) ───────────────────────────────

export type EntityNode = string | { entity: TelegramEntity; children: EntityNode[] }

/**
 * Turn Telegram's flat entity list into a tree for rendering. Telegram
 * guarantees entities either nest or don't touch, so sorting by offset
 * (longest first on ties) puts each parent right before its children.
 * Offsets are UTF-16 units — the same units JS string indices use.
 */
export function buildEntityTree(text: string, entities: TelegramEntity[]): EntityNode[] {
  const sorted = entities
    .filter(e => e.length > 0)
    .sort((a, b) => a.offset - b.offset || b.length - a.length)
  return entityNodes(text, sorted, 0, text.length)
}

function entityNodes(text: string, ents: TelegramEntity[], start: number, end: number): EntityNode[] {
  const out: EntityNode[] = []
  let pos = start
  let i = 0
  while (i < ents.length) {
    const e = ents[i]
    const eEnd = Math.min(e.offset + e.length, end)
    let j = i + 1
    while (j < ents.length && ents[j].offset < eEnd) j++
    // An entity overlapping the previous one shouldn't happen — skip rather than duplicate text
    if (e.offset >= pos) {
      if (e.offset > pos) out.push(text.slice(pos, e.offset))
      out.push({ entity: e, children: entityNodes(text, ents.slice(i + 1, j), e.offset, eEnd) })
      pos = eEnd
    }
    i = j
  }
  if (pos < end) out.push(text.slice(pos, end))
  return out
}

// ─── Hot rivalries ───────────────────────────────────────────────────────────

export type RivalryKind = 'clean' | 'runoff' | 'tech' | 'away' | 'out' | 'live'

/** One poll where both books of a pair were on the ballot */
export interface RivalryDuel {
  pollId: number
  date: string
  aVotes: number
  bVotes: number
  runoff: boolean
}

export interface Rivalry {
  a: Book                    // the winner when there is one
  b: Book
  kind: RivalryKind
  winner: 'a' | null
  meetings: number           // poll sessions both were in (a runoff folds into its stage 1)
  duels: RivalryDuel[]       // chronological; a shared runoff is its own entry
  aLead: number
  bLead: number
  ties: number
  /** The poll that elected the winner, when the pair met there (clean / runoff) */
  decisive: RivalryDuel | null
}

const ENDED_LATER: Record<Book['status'], number> = { read: 0, to_read: 1, removed: 2 }

/**
 * Pairs of books that met most often in polls, with how the rivalry ended:
 * - clean — the winner was elected in a session where the rival was also on the ballot
 * - runoff — both books reached the runoff that elected the winner
 * - tech — the rival was removed from the list without ever beating the winner to it
 * - away — the winner was elected in a poll without the rival, who wasn't removed
 * - out — both removed; live — both still to_read
 * Winner of two read books is whichever was elected first.
 */
export function hotRivalries(
  books: Book[],
  polls: Poll[],
  votes: PollVote[],
  { minMeetings = 5, limit = 10 } = {},
): Rivalry[] {
  const bookById = new Map(books.map(b => [b.id, b]))
  const pollById = new Map(polls.map(p => [p.id, p]))
  const rootOf = (p: Poll) => p.parent_poll_id ?? p.id

  const votesByPoll = new Map<number, PollVote[]>()
  for (const v of votes) {
    if (!bookById.has(v.book_id) || !pollById.has(v.poll_id)) continue
    const list = votesByPoll.get(v.poll_id) ?? []
    list.push(v)
    votesByPoll.set(v.poll_id, list)
  }

  // key "x-y" with x < y → duels in the x/y orientation
  const pairs = new Map<string, { x: number; y: number; duels: RivalryDuel[] }>()
  for (const [pollId, list] of votesByPoll) {
    const poll = pollById.get(pollId)!
    const sorted = [...list].sort((a, b) => a.book_id - b.book_id)
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const x = sorted[i], y = sorted[j]
        if (x.book_id === y.book_id) continue
        const key = `${x.book_id}-${y.book_id}`
        let pair = pairs.get(key)
        if (!pair) pairs.set(key, pair = { x: x.book_id, y: y.book_id, duels: [] })
        pair.duels.push({
          pollId, date: poll.date, aVotes: x.votes_count, bVotes: y.votes_count, runoff: poll.stage === 2,
        })
      }
    }
  }

  const result: Rivalry[] = []
  for (const { x, y, duels } of pairs.values()) {
    const meetings = new Set(duels.map(d => rootOf(pollById.get(d.pollId)!))).size
    if (meetings < minMeetings) continue
    duels.sort((p, q) => p.date.localeCompare(q.date) || Number(p.runoff) - Number(q.runoff))
    result.push(resolveRivalry(bookById.get(x)!, bookById.get(y)!, duels, meetings, pollById))
  }

  return result
    .sort((p, q) =>
      q.meetings - p.meetings
      || q.duels[q.duels.length - 1].date.localeCompare(p.duels[p.duels.length - 1].date))
    .slice(0, limit)
}

function resolveRivalry(
  x: Book, y: Book, duels: RivalryDuel[], meetings: number, pollById: Map<number, Poll>,
): Rivalry {
  const flip = (d: RivalryDuel): RivalryDuel => ({ ...d, aVotes: d.bVotes, bVotes: d.aVotes })
  const build = (a: Book, b: Book, ds: RivalryDuel[], kind: RivalryKind, winner: 'a' | null,
    decisive: RivalryDuel | null): Rivalry => ({
    a, b, kind, winner, meetings, duels: ds, decisive,
    aLead: ds.filter(d => d.aVotes > d.bVotes).length,
    bLead: ds.filter(d => d.bVotes > d.aVotes).length,
    ties: ds.filter(d => d.aVotes === d.bVotes).length,
  })

  if (x.status === 'to_read' && y.status === 'to_read') {
    return orientUndecided(x, y, duels, flip, 'live', build)
  }
  if (x.status === 'removed' && y.status === 'removed') {
    return orientUndecided(x, y, duels, flip, 'out', build)
  }

  // Someone won: the elected one (earlier of two), else the one still waiting against a removed rival
  let xWins: boolean
  if (x.status === 'read' && y.status === 'read') {
    xWins = (x.elected_at ?? '9999') <= (y.elected_at ?? '9999')
  } else {
    xWins = ENDED_LATER[x.status] < ENDED_LATER[y.status]
  }
  const [a, b] = xWins ? [x, y] : [y, x]
  const ds = xWins ? duels : duels.map(flip)

  if (a.status !== 'read') return build(a, b, ds, 'tech', 'a', null)

  const electedPoll = a.elected_poll_id != null ? pollById.get(a.elected_poll_id) : undefined
  const session = electedPoll ? electedPoll.parent_poll_id ?? electedPoll.id : null
  const inSession = ds.filter(d => {
    const p = pollById.get(d.pollId)!
    return (p.parent_poll_id ?? p.id) === session
  })
  const runoff = inSession.find(d => d.runoff)
  if (runoff) return build(a, b, ds, 'runoff', 'a', runoff)
  if (inSession.length) return build(a, b, ds, 'clean', 'a', inSession[0])
  return build(a, b, ds, b.status === 'removed' ? 'tech' : 'away', 'a', null)
}

function orientUndecided(
  x: Book, y: Book, duels: RivalryDuel[],
  flip: (d: RivalryDuel) => RivalryDuel,
  kind: RivalryKind,
  build: (a: Book, b: Book, ds: RivalryDuel[], kind: RivalryKind, winner: null, decisive: null) => Rivalry,
): Rivalry {
  // the book that led more often goes first
  const xLead = duels.filter(d => d.aVotes > d.bVotes).length
  const yLead = duels.filter(d => d.bVotes > d.aVotes).length
  return yLead > xLead ? build(y, x, duels.map(flip), kind, null, null) : build(x, y, duels, kind, null, null)
}

/** "1 сентября 2023" */
export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(iso))
    .replace(/\s*г\.$/, '')
}

const SHORT_MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

/** "окт 2022" */
export function formatMonthYear(iso: string): string {
  return `${SHORT_MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
}

/**
 * Two lines describing how a rivalry ended. Titles only ever appear in the
 * nominative inside «», the other book is "соперник"/"проигравший" — so no
 * phrase depends on a title's gender or case.
 */
export function rivalryText(r: Rivalry): { note: string; after: string } {
  const n = r.duels.length
  const last = r.duels[n - 1]
  if (r.kind === 'live') {
    return { note: 'Обе книги в списке «Будем читать».', after: `Последняя встреча: ${formatLongDate(last.date)}.` }
  }
  if (r.kind === 'out') {
    return { note: 'Обе книги удалены из списка, выбора клуба не было.', after: `Ничьих: ${r.ties} из ${n}.` }
  }

  const w = `«${r.a.title}»`
  const elected = r.a.elected_at ? formatLongDate(r.a.elected_at) : null
  const score = r.decisive ? `${r.decisive.aVotes}:${r.decisive.bVotes}` : ''
  let note: string
  switch (r.kind) {
    case 'clean':
      note = `Выбор клуба: ${w}, ${elected}. Соперник был в том же опросе, счёт ${score}.`
      break
    case 'runoff':
      note = `Второй тур ${formatLongDate(r.decisive!.date)}, счёт ${score}. Выбор клуба: ${w}.`
      break
    case 'tech':
      note = elected
        ? `Соперник удалён из списка. Выбор клуба: ${w}, ${elected}.`
        : `Соперник удалён из списка. ${w} — по-прежнему в списке «Будем читать».`
      break
    default:
      note = `Выбор клуба: ${w}, ${elected}. Соперника в том опросе не было.`
  }

  let after: string
  if (r.bLead > r.aLead) {
    after = `Перевес в опросах при этом был у проигравшего: ${r.bLead} из ${n}.`
  } else if (r.b.status === 'read' && r.b.elected_at) {
    after = `Проигравший тоже дождался очереди: выбор клуба ${formatLongDate(r.b.elected_at)}.`
  } else if (r.b.status === 'to_read') {
    after = 'Соперник по-прежнему в списке «Будем читать».'
  } else if (r.kind === 'tech') {
    after = `Счёт в опросах: ${r.aLead}:${r.bLead}.`
  } else {
    after = 'Соперник позже удалён из списка.'
  }
  return { note, after }
}

// ─── Lucky / unlucky / buried books ──────────────────────────────────────────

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
