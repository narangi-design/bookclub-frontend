import './RivalsCarousel.scss'
import { useRef, useState } from 'react'
import CoverImage from '@/components/layout/CoverImage'
import { formatDate, formatMonthYear, rivalryText } from '@/utils'
import type { Rivalry, RivalryKind } from '@/utils'

const KIND_LABELS: Record<RivalryKind, string> = {
  clean: 'Чистая победа',
  runoff: 'Победа во втором туре',
  tech: 'Техническая победа',
  away: 'Заочная победа',
  out: 'Обе выбыли',
  live: 'Соперничество продолжается',
}

// Winner green, loser red; an undecided pair gets two neutral colors so the strip still tells them apart
function sideColors(r: Rivalry): [string, string] {
  return r.winner ? ['var(--rival-win)', 'var(--rival-lose)'] : ['var(--rival-neutral-a)', 'var(--rival-neutral-b)']
}

function Crown() {
  return (
    <svg aria-hidden="true" width="16" height="13" viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M3 17h20M3 17L2 5l6 5 5-8 5 8 6-5-1 12" />
    </svg>
  )
}

function Side({ r, side }: { r: Rivalry; side: 'a' | 'b' }) {
  const book = r[side]
  const won = r.winner === side
  const lost = (r.winner != null && !won) || r.kind === 'out'
  const color = sideColors(r)[side === 'a' ? 0 : 1]
  return (
    <div className="rivals-side">
      <div className={`rivals-cover${won ? ' rivals-cover--win' : ''}${lost ? ' rivals-cover--lost' : ''}`}>
        <CoverImage coverSize="default" coverUrl={book.cover_url} title={book.title} />
      </div>
      <div className="rivals-band-slot">
        {won
          ? <div className="rivals-band"><Crown />Победитель</div>
          : <div className="rivals-line" style={{ background: color }} />}
      </div>
    </div>
  )
}

function Slide({ r, index, total, authorById }: {
  r: Rivalry; index: number; total: number; authorById: Record<number, string>
}) {
  const author = (side: 'a' | 'b') => (r[side].author_id != null ? authorById[r[side].author_id!] : undefined)
  const { note, after } = rivalryText(r)
  const [aColor, bColor] = sideColors(r)
  const hasRunoff = r.duels.some(d => d.runoff)
  const first = r.duels[0].date
  const last = r.duels[r.duels.length - 1].date
  return (
    <>
      <div className="rivals-head">
        <span>Пара {index + 1} из {total}</span>
        <span>{formatMonthYear(first)} — {formatMonthYear(last)}</span>
      </div>

      <div className="rivals-body">
        <div className="rivals-faceoff">
          <Side r={r} side="a" />
          <div className="rivals-vs">
            <span className="rivals-vs-mark">VS</span>
            <span className="rivals-vs-caption">всего дуэлей</span>
            <span className="rivals-vs-count">{r.meetings}</span>
            {hasRunoff && <span className="rivals-vs-runoff">+ второй тур</span>}
          </div>
          <Side r={r} side="b" />
          <div className="rivals-title">
            <p className="rivals-title-name">{r.a.title}</p>
            {author('a') && <p className="rivals-title-author">{author('a')}</p>}
          </div>
          <div />
          <div className="rivals-title">
            <p className="rivals-title-name">{r.b.title}</p>
            {author('b') && <p className="rivals-title-author">{author('b')}</p>}
          </div>
        </div>

        <div className="rivals-details">
          <div className={`rivals-verdict rivals-verdict--${r.kind}`}>
            <span className="rivals-verdict-label">{KIND_LABELS[r.kind]}</span>
            <p className="rivals-verdict-note">{note}</p>
            <p className="rivals-verdict-after">{after}</p>
          </div>

          <div className="rivals-score">
            <div className="rivals-score-head">
              <span className="rivals-score-label">Кто был впереди</span>
              <span className="rivals-score-ties">ничьих: {r.ties}</span>
            </div>
            <div className="rivals-score-big">
              <span style={{ color: aColor }}>{r.aLead}</span>
              <span className="rivals-score-colon">:</span>
              <span style={{ color: bColor }}>{r.bLead}</span>
            </div>
            <div className="rivals-strip">
              {r.duels.map(d => {
                const lead = d.aVotes > d.bVotes ? 'a' : d.bVotes > d.aVotes ? 'b' : null
                return (
                  <div
                    key={d.pollId}
                    className={`rivals-cell${lead ? '' : ' rivals-cell--tie'}${d.runoff ? ' rivals-cell--runoff' : ''}`}
                    style={lead ? { background: lead === 'a' ? aColor : bColor } : undefined}
                    title={`${formatDate(d.date)}${d.runoff ? ', второй тур' : ''} · ${d.aVotes}:${d.bVotes}`}
                  >
                    {d.runoff ? 'II' : lead ? '' : '='}
                  </div>
                )
              })}
            </div>
            <div className="rivals-strip-dates">
              <span>{formatDate(first)}</span>
              <span>{formatDate(last)}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default function RivalsCarousel({ rivalries, authorById }: {
  rivalries: Rivalry[]
  authorById: Record<number, string>
}) {
  const [active, setActive] = useState(0)
  const touchX = useRef<number | null>(null)
  const total = rivalries.length
  if (!total) return null
  const current = Math.min(active, total - 1)
  const go = (i: number) => setActive((i + total) % total)

  return (
    <div
      className="rivals"
      onTouchStart={e => { touchX.current = e.touches[0].clientX }}
      onTouchEnd={e => {
        if (touchX.current == null) return
        const dx = e.changedTouches[0].clientX - touchX.current
        touchX.current = null
        if (Math.abs(dx) > 40) go(dx < 0 ? current + 1 : current - 1)
      }}
    >
      {/* All slides share one grid cell, so the block is as tall as the tallest one and never jumps */}
      <div className="rivals-stack">
        {rivalries.map((r, i) => (
          <article
            key={`${r.a.id}-${r.b.id}`}
            className={`rivals-slide${i === current ? ' rivals-slide--active' : ''}`}
            aria-hidden={i !== current}
          >
            <Slide r={r} index={i} total={total} authorById={authorById} />
          </article>
        ))}
      </div>

      <div className="rivals-nav">
        <button type="button" className="rivals-arrow" aria-label="Предыдущая пара" onClick={() => go(current - 1)}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <div className="rivals-dots">
          {rivalries.map((r, i) => (
            <button
              key={`${r.a.id}-${r.b.id}`}
              type="button"
              className={`rivals-dot${i === current ? ' rivals-dot--active' : ''}`}
              aria-label={`Пара ${i + 1}`}
              aria-current={i === current}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <button type="button" className="rivals-arrow" aria-label="Следующая пара" onClick={() => go(current + 1)}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
        </button>
      </div>
    </div>
  )
}
