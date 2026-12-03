// Hot rivalries: pairs of books that keep meeting on the ballot
import type { Book, Poll, PollVote } from '@/types'
import { formatLongDate } from './format'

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
