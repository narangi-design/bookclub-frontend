import './YearNominations.scss'
import type { AwardVote, Book } from '@/types'
import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import CoverImage from '@/components/layout/CoverImage'
import { useBooks, usePolls, usePollVotes } from '@/hooks'
import {
  plural, longestWaits, fastestPick, eternalSecond, landslide, loveHate, yearPollFacts,
} from '@/utils'

interface Props {
  year: number
  /** That year's award_votes rows: the year's books, and «Любовь и ненависть» */
  votes: AwardVote[]
  authorById: Record<number, string>
  totalVoters: number | null
  avgBooksRead: number | null
}

interface Nomination {
  name: string
  quip: string
  books: Book[]
  value: string
  unit: string
}

/**
 * «Номинации года»: a playful list (longest wait, fastest pick, eternal
 * runner-up, landslide, love-hate) and the year's numbers under it. Each
 * nomination shows up only when the year's data has one.
 */
export default function YearNominations({ year, votes, authorById, totalVoters, avgBooksRead }: Props) {
  const { data: books = [] } = useBooks()
  const { data: polls = [] } = usePolls()
  const { data: pollVotes = [] } = usePollVotes()
  const bookById = new Map(books.map(b => [b.id, b]))

  const nominations: Nomination[] = []

  const waits = longestWaits(books, year)
  if (waits.length > 0) {
    const days = waits[waits.length - 1].days
    nominations.push({
      name: 'Самое долгое ожидание',
      quip: waits.length > 1
        ? 'Терпение вознаграждено: обе дождались своего часа.'
        : 'Терпение вознаграждено: дождалась своего часа.',
      books: waits.map(w => w.book),
      value: waits.map(w => w.days).join(' / '),
      unit: plural(days, ['день в очереди', 'дня в очереди', 'дней в очереди']),
    })
  }

  const fastest = fastestPick(books, year)
  if (fastest && !waits.some(w => w.book.id === fastest.book.id)) {
    nominations.push({
      name: 'Самый быстрый выбор',
      quip: 'Попала в список — и почти сразу читалась.',
      books: [fastest.book],
      value: String(fastest.days),
      unit: plural(fastest.days, ['день от списка до выбора', 'дня от списка до выбора', 'дней от списка до выбора']),
    })
  }

  const second = eternalSecond(books, polls, pollVotes, year)
  if (second) {
    nominations.push({
      name: 'Вечно вторая',
      quip: 'Столько опросов — и ни одной победы. Мы в тебя верим.',
      books: [second.book],
      value: String(second.polls),
      unit: plural(second.polls, ['опрос без победы', 'опроса без победы', 'опросов без победы']),
    })
  }

  const win = landslide(polls, pollVotes, year)
  const winBook = win && bookById.get(win.bookId)
  if (win && winBook) {
    const lead = win.runnerUp === 0 ? null
      : win.votes >= 3 * win.runnerUp ? 'втрое' : win.votes >= 2 * win.runnerUp ? 'вдвое' : 'заметно'
    nominations.push({
      name: 'Единодушие',
      quip: lead
        ? `Из ${win.options} ${plural(win.options, ['книги', 'книг', 'книг'])} — ${lead} больше голосов, чем у ближайшей соперницы. Второй тур не понадобился.`
        : 'Соперницы не получили ни одного голоса.',
      books: [winBook],
      value: `${win.votes} : ${win.runnerUp}`,
      unit: 'в первом туре',
    })
  }

  const torn = loveHate(votes)
  const tornBook = torn && bookById.get(torn.book_id)
  if (torn && tornBook) {
    nominations.push({
      name: 'Любовь и ненависть',
      quip: 'Кому-то — книга года, кому-то — антикнига.',
      books: [tornBook],
      value: `${torn.liked_votes} / ${torn.disliked_votes}`,
      unit: 'в любимых / в антикнигах',
    })
  }

  const facts = yearPollFacts(polls, pollVotes, year)
  const authors = new Set(votes.map(v => bookById.get(v.book_id)?.author_id).filter(a => a != null)).size
  const factList: Array<[number | string, string] | null> = [
    [votes.length, plural(votes.length, ['книгу прочитали', 'книги прочитали', 'книг прочитали'])],
    authors > 0 ? [authors, plural(authors, ['автор', 'разных автора', 'разных авторов'])] : null,
    facts.booksInPolls > 0
      ? [facts.booksInPolls, plural(facts.booksInPolls, ['книга побывала в опросах', 'книги побывали в опросах', 'книг побывали в опросах'])]
      : null,
    [facts.runoffs, plural(facts.runoffs, ['второй тур', 'вторых тура', 'вторых туров'])],
    facts.totalVotes > 0 ? [facts.totalVotes, plural(facts.totalVotes, ['голос в опросах', 'голоса в опросах', 'голосов в опросах'])] : null,
    facts.peakVoters > 0
      ? [facts.peakVoters, plural(facts.peakVoters, ['человек — пик явки', 'человека — пик явки', 'человек — пик явки'])]
      : null,
    totalVoters != null
      ? [totalVoters, plural(totalVoters, ['участник премии', 'участника премии', 'участников премии'])]
      : null,
    avgBooksRead != null
      ? [avgBooksRead.toLocaleString('ru-RU'), plural(avgBooksRead, ['книга в среднем на человека', 'книги в среднем на человека', 'книг в среднем на человека'])]
      : null,
  ]

  const authorsOf = (list: Book[]) =>
    list.map(b => (b.author_id != null ? authorById[b.author_id] : null)).filter(Boolean).join(' · ')

  return (
    <section className="section year-noms">
      <h2 className="section-title">Номинации года</h2>

      {nominations.length > 0 && (
        <div className="yn-list">
          {nominations.map(n => (
            <div key={n.name} className="yn-row">
              <div className="yn-name">{n.name}</div>
              <p className="yn-quip">{n.quip}</p>
              <div className={`yn-cover${n.books.length > 1 ? ' yn-cover--pair' : ''}`}>
                {n.books.map(b => (
                  <Link key={b.id} to={`/books/${b.id}`} className="yn-cover-link">
                    <CoverImage coverSize="small" coverUrl={b.cover_url} title={b.title} />
                  </Link>
                ))}
              </div>
              <div className="yn-book">
                <div className="yn-title">
                  {n.books.length === 1
                    ? <Link to={`/books/${n.books[0].id}`}>{n.books[0].title}</Link>
                    : n.books.map((b, i) => (
                      <Fragment key={b.id}>
                        {i > 0 && ' и '}
                        <Link to={`/books/${b.id}`}>«{b.title}»</Link>
                      </Fragment>
                    ))}
                </div>
                <div className="yn-author">{authorsOf(n.books)}</div>
              </div>
              <div className="yn-value">
                <span className="yn-num">{n.value}</span>
                <span className="yn-unit">{n.unit}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="yn-facts">
        {factList.filter(f => f !== null).map(([n, label]) => (
          <div key={label} className="yn-fact">
            <span className="yn-fact-num">{n}</span>
            <span className="yn-fact-label">{label}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
