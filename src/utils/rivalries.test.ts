import { describe, it, expect } from 'vitest'
import { hotRivalries, rivalryText } from './rivalries'
import { formatLongDate } from './format'
import { makeBook, makePoll, makeVote } from './testFixtures'
import type { Book } from '@/types'

describe('hotRivalries', () => {
  // Five stage-1 polls where books 1 and 2 meet; votes as [book1, book2]
  const scores: Array<[number, number]> = [[5, 3], [2, 4], [3, 3], [6, 1], [4, 2]]
  const basePolls = scores.map((_, i) => makePoll({ id: i + 1, date: `2023-0${i + 1}-10` }))
  const baseVotes = scores.flatMap(([x, y], i) => [makeVote(i * 2 + 1, i + 1, 1, x), makeVote(i * 2 + 2, i + 1, 2, y)])

  function run(b1: Partial<Book>, b2: Partial<Book>, polls = basePolls, votes = baseVotes) {
    const books = [makeBook({ id: 1, title: 'Первая', ...b1 }), makeBook({ id: 2, title: 'Вторая', ...b2 })]
    return hotRivalries(books, polls, votes)
  }

  it('skips pairs that met fewer than minMeetings times', () => {
    expect(run({}, {}, basePolls.slice(0, 4), baseVotes.slice(0, 8))).toEqual([])
  })

  it('counts meetings, leads and ties', () => {
    const [r] = run({}, {})
    expect(r.meetings).toBe(5)
    expect(r.duels).toHaveLength(5)
    expect([r.aLead, r.bLead, r.ties]).toEqual([3, 1, 1])
  })

  it('live when both are still to_read, leader goes first', () => {
    const [r] = run({}, {})
    expect(r.kind).toBe('live')
    expect(r.winner).toBeNull()
    expect(r.a.id).toBe(1)
  })

  it('out when both were removed', () => {
    expect(run({ status: 'removed' }, { status: 'removed' })[0].kind).toBe('out')
  })

  it('clean when the winner was elected in a poll with the rival', () => {
    const [r] = run({}, { status: 'read', elected_poll_id: 5, elected_at: '2023-05-10' })
    expect(r.kind).toBe('clean')
    expect(r.a.id).toBe(2)
    expect(r.decisive).toMatchObject({ pollId: 5, aVotes: 2, bVotes: 4 })
    // orientation flips with the winner
    expect([r.aLead, r.bLead]).toEqual([1, 3])
  })

  it('away when the winner was elected without the rival, who is still waiting', () => {
    const polls = [...basePolls, makePoll({ id: 6, date: '2023-07-01' })]
    const [r] = run({ status: 'read', elected_poll_id: 6, elected_at: '2023-07-01' }, {}, polls)
    expect(r.kind).toBe('away')
  })

  it('tech when the rival was removed and the winner elected elsewhere — or not yet elected', () => {
    const polls = [...basePolls, makePoll({ id: 6, date: '2023-07-01' })]
    expect(run({ status: 'read', elected_poll_id: 6, elected_at: '2023-07-01' }, { status: 'removed' }, polls)[0].kind)
      .toBe('tech')
    const [r] = run({ status: 'removed' }, {})
    expect(r.kind).toBe('tech')
    expect(r.a.id).toBe(2)
  })

  it('runoff when both reached the deciding second round; it folds into its stage-1 meeting', () => {
    const polls = [...basePolls, makePoll({ id: 6, date: '2023-05-11', stage: 2, parent_poll_id: 5 })]
    const votes = [...baseVotes, makeVote(11, 6, 1, 8), makeVote(12, 6, 2, 4)]
    const [r] = run({ status: 'read', elected_poll_id: 6, elected_at: '2023-05-11' }, { status: 'removed' }, polls, votes)
    expect(r.kind).toBe('runoff')
    expect(r.meetings).toBe(5)
    expect(r.duels).toHaveLength(6)
    expect(r.duels[5]).toMatchObject({ runoff: true, aVotes: 8, bVotes: 4 })
  })

  it('earlier-elected book wins when both were read', () => {
    const [r] = run(
      { status: 'read', elected_poll_id: 5, elected_at: '2023-05-10' },
      { status: 'read', elected_poll_id: null, elected_at: '2024-01-01' },
    )
    expect(r.a.id).toBe(1)
    expect(r.kind).toBe('clean')
  })
})

describe('rivalryText', () => {
  const polls = [1, 2, 3, 4, 5].map(i => makePoll({ id: i, date: `2023-0${i}-10` }))
  const votes = [[5, 3], [2, 4], [3, 3], [6, 1], [4, 2]]
    .flatMap(([x, y], i) => [makeVote(i * 2 + 1, i + 1, 1, x), makeVote(i * 2 + 2, i + 1, 2, y)])

  it('names the winner only in the nominative and describes the loser generically', () => {
    const books = [
      makeBook({ id: 1, title: 'Лолита', status: 'removed' }),
      makeBook({ id: 2, title: 'Волшебник', status: 'read', elected_poll_id: 5, elected_at: '2023-05-10' }),
    ]
    const [r] = hotRivalries(books, polls, votes)
    const { note, after } = rivalryText(r)
    expect(note).toBe(`Выбор клуба: «Волшебник», ${formatLongDate('2023-05-10')}. Соперник был в том же опросе, счёт 2:4.`)
    expect(after).toBe('Перевес в опросах при этом был у проигравшего: 3 из 5.')
    expect(note + after).not.toContain('Лолит')
  })

  it('formats long dates without the year suffix', () => {
    expect(formatLongDate('2023-09-01')).toBe('1 сентября 2023')
  })
})
