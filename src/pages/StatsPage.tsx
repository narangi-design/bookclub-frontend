import './StatsPage.scss'
import { useState } from 'react'
import {
  memberActivityData,
  booksAddedByMonth, avgDaysToElect, medianDaysToElect,
  pollParticipationTimeline, topRunnerUps, hotRivalries,
  luckyBooks, unluckyBooks, buriedBooks, formatMonthYear, plural, medianVoters,
} from '@/utils'
import StatNumberCard from '@/components/layout/StatNumberCard'
import RivalsCarousel from '@/components/layout/RivalsCarousel'
import type { Book } from '@/types'
import { useBooks, usePollVotes, useMembers, usePolls, useAuthors, usePageTitle } from '@/hooks'
import {
  HBarChart, SimpleLineChart, GroupedBarChart,
} from '@/components/charts'
import { diagramColors } from '@/components/charts/theme'

function SectionTitle({ children }: { children: string }) {
  return <h2 className="section-title">{children}</h2>
}

function ChartCard({ title, hint, children, wide }: {
  title: string; hint?: string; children: React.ReactNode; wide?: boolean
}) {
  return (
    <div className={`chart-card${wide ? ' chart-card--wide' : ''}`}>
      <div>
        <h3 className="card-label">{title}</h3>
        {hint && <p className="card-hint">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

/** A ranked book list: title with its author under it, and a value on the right */
function RankList({ rows }: { rows: Array<{ key: number; title: string; author?: string; value: string | number }> }) {
  return (
    <div className="rank-list">
      {rows.map(r => (
        <div key={r.key} className="rank-row">
          <div className="rank-row-main">
            <span className="rank-row-title">{r.title}</span>
            {r.author && <span className="rank-row-author">{r.author}</span>}
          </div>
          <span className="rank-row-value">{r.value}</span>
        </div>
      ))}
    </div>
  )
}

export default function StatsPage() {
  usePageTitle('Статистика элитного книжного клуба')
  const [runnerUpFilter, setRunnerUpFilter] = useState<'all' | 'to_read'>('all')

  const { data: books = [] } = useBooks()
  const { data: pollVotes = [] } = usePollVotes()
  const { data: members = [] } = useMembers()
  const { data: polls = [] } = usePolls()
  const { data: authors = [] } = useAuthors()


  const authorById: Record<number, string> = Object.fromEntries(authors.map(a => [a.id, a.name]))
  const authorOf = (b: Book) => (b.author_id != null ? authorById[b.author_id] : undefined)

  // ── Section: Книги ───────────────────────────────────────────────────────
  const addedByMonth = booksAddedByMonth(books)
  const avgDays = avgDaysToElect(books)
  const medianDays = medianDaysToElect(books)
  const usualVoters = medianVoters(polls)
  const months = (d: number) => (d / 30.44).toLocaleString('ru-RU', { maximumFractionDigits: 1 })
  const lucky = luckyBooks(books, polls, pollVotes)
  const unlucky = unluckyBooks(books, polls, pollVotes, 8)
  const buried = buriedBooks(books, polls, pollVotes, 8)

  // ── Section: Голосования ─────────────────────────────────────────────────
  const participation = pollParticipationTimeline(polls)
  const runnerUps = topRunnerUps(books, polls, pollVotes, 10, runnerUpFilter === 'to_read')
  const rivalries = hotRivalries(books, polls, pollVotes)

  // ── Section: Участники ───────────────────────────────────────────────────
  const memberActivity = memberActivityData(books, members)

  return (
    <div className="page stats-page">
      <div className="eyebrow eyebrow--amber">Только для своих</div>
      <h1 className="page-title">Всякая стата</h1>

      <div className="stats-numbers">
        <StatNumberCard value={`${months(avgDays)} мес.`} label="В среднем ждут выбора" sub={`медиана — ${months(medianDays)} ${plural(Math.round(medianDays / 30.44), ['месяц', 'месяца', 'месяцев'])}`} subMuted />
        <StatNumberCard value={lucky.length} label="Выбраны сразу" sub="в первом же своём опросе" subMuted />
        {usualVoters != null && <StatNumberCard value={usualVoters} label="Голосуют обычно" sub="человек за опрос, медиана" subMuted />}
      </div>

      <SectionTitle>Книги</SectionTitle>
      <div className="charts-grid">

        <ChartCard title="Добавлено книг по месяцам" wide>
          <SimpleLineChart data={addedByMonth} xKey="month" yKey="count" xInterval={3} name="Книг" />
        </ChartCard>

        {/* Lucky, unlucky, forgotten — side by side on desktop, same height */}
        <div className="trio-row">
          <ChartCard title="Погнали" hint="Добавлены — и выбраны в ближайшем же опросе">
            <RankList rows={lucky.slice(0, 8).map(b => ({
              key: b.id, title: b.title, author: authorOf(b),
              value: b.elected_at ? formatMonthYear(b.elected_at) : '',
            }))} />
          </ChartCard>

          <ChartCard title="Хромая судьба" hint="Больше всех опросов — и так и не выбраны">
            <RankList rows={unlucky.map(({ book, lost }) => ({
              key: book.id, title: book.title, author: authorOf(book), value: lost,
            }))} />
          </ChartCard>

          <ChartCard title="Погребённый великан" hint="Дольше всех в очереди без опросов">
            <RankList rows={buried.map(({ book, since }) => ({
              key: book.id, title: book.title, author: authorOf(book), value: `с ${formatMonthYear(since)}`,
            }))} />
          </ChartCard>
        </div>

      </div>

      <SectionTitle>Голосования</SectionTitle>
      <div className="charts-grid">

        {rivalries.length > 0 && (
          <ChartCard title="Жаркое соперничество" hint="Книги, которые чаще всех встречались в одних опросах" wide>
            <RivalsCarousel rivalries={rivalries} authorById={authorById} />
          </ChartCard>
        )}

        <ChartCard title="Участие в голосованиях (по людям)" wide>
          <SimpleLineChart
            data={participation} xKey="date" yKey="totalVoters"
            xInterval={9} yWidth={28} name="Человек"
            tooltipLabelFormatter={l => `Голосование ${String(l)}`}
            tooltipFormatter={(v: number) => [v, 'Человек']}
          />
        </ChartCard>

        <ChartCard title="Вторые места" wide>
          <div className="filter-row" style={{ marginBottom: 'var(--sp-3)' }}>
            <button
              className={`filter-btn${runnerUpFilter === 'all' ? ' filter-btn--active' : ''}`}
              onClick={() => setRunnerUpFilter('all')}
            >Все</button>
            <button
              className={`filter-btn${runnerUpFilter === 'to_read' ? ' filter-btn--active' : ''}`}
              onClick={() => setRunnerUpFilter('to_read')}
            >В очереди</button>
          </div>
          <HBarChart
            data={runnerUps.map(x => ({
              name: `${x.book.title}${x.book.author_id != null ? `, ${authorById[x.book.author_id] ?? ''}` : ''}`,
              votes: x.count,
            }))}
            dataKey="votes" valueLabel="Раз"
          />
        </ChartCard>

      </div>

      <SectionTitle>Участники</SectionTitle>
      <div className="pairs-grid">

        <ChartCard title="Активность участников (предложено vs выбрано)" wide>
          <GroupedBarChart
            data={memberActivity.slice(0, 10).map(d => ({ ...d, other: d.nominated - d.elected }))}
            xKey="name"
            bars={[
              { key: 'elected', name: 'Выбрано', color: diagramColors[0] },
              { key: 'other', name: 'Не выбрано', color: diagramColors[4] },
            ]}
            height={300} stacked
          />
        </ChartCard>

      </div>

    </div>
  )
}
