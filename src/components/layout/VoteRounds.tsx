import './VoteRounds.scss'
import { useState } from 'react'
import { formatDate, plural } from '@/utils'
import VoteBarList, { type VoteEntry } from './VoteBarList'

export interface VoteRound {
  key: string | number
  entries: VoteEntry[]
  winnerKey?: string | number | null
  totalVoters?: number | null
  date?: string
}

interface Props {
  /** Rounds in chronological order (first round first, runoff last). */
  rounds: VoteRound[]
  /** Collapse the first round's list to this many rows («ещё N книг →»). */
  limit?: number
}

const voted = (n: number) => `${n} ${plural(n, ['голосовал', 'голосовали', 'голосовали'])}`
const fromBooks = (n: number) => `выбор из ${n} ${plural(n, ['книги', 'книг', 'книг'])}`

/** One poll's results. Two rounds: the runoff (the result) on the left, the
 *  tied first round on the right; stacked on phones. */
export default function VoteRounds({ rounds, limit }: Props) {
  const [first, runoff] = rounds
  if (!first) return null

  const firstMeta = [first.totalVoters != null ? voted(first.totalVoters) : null, fromBooks(first.entries.length)].filter(Boolean).join(' · ')

  if (!runoff) {
    return (
      <div className="vote-rounds">
        <div className="vote-round">
          <div className="vote-round-meta">{firstMeta}</div>
          <Bars round={first} limit={limit} />
        </div>
      </div>
    )
  }

  const runoffMeta = [runoff.totalVoters != null ? voted(runoff.totalVoters) : null, runoff.date ? formatDate(runoff.date) : null].filter(Boolean).join(' · ')
  return (
    <div className="vote-rounds vote-rounds--two">
      <div className="vote-round vote-round--runoff">
        <div className="vote-round-label vote-round-label--accent">Итог · второй тур</div>
        {runoffMeta && <div className="vote-round-meta">{runoffMeta}</div>}
        <Bars round={runoff} />
      </div>
      <div className="vote-round">
        <div className="vote-round-label">Первый тур · ничья</div>
        <div className="vote-round-meta">{firstMeta}</div>
        <Bars round={first} limit={limit} />
      </div>
    </div>
  )
}

function Bars({ round, limit }: { round: VoteRound; limit?: number }) {
  const [open, setOpen] = useState(false)
  const cut = limit != null && round.entries.length > limit + 1 && !open
  const shown = cut ? round.entries.slice(0, limit) : round.entries
  const rest = round.entries.length - (limit ?? 0)
  return (
    <>
      <VoteBarList entries={shown} winnerKey={round.winnerKey} totalVoters={round.totalVoters} />
      {limit != null && round.entries.length > limit + 1 && (
        <button type="button" className="vote-round-more" onClick={() => setOpen(o => !o)}>
          {open ? 'свернуть' : `ещё ${rest} ${plural(rest, ['книга', 'книги', 'книг'])} →`}
        </button>
      )}
    </>
  )
}
