import './MiniAppHome.scss'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthors, useBooks, useClubStatus, useMembers, useNextMeeting, useSurveyMeta } from '@/hooks'
import { formatDayMonth, formatMeetingTime, openExternal, telegramWebApp } from '@/utils'
import CurrentBook from '@/components/dashboard/CurrentBook'
import Icon, { type IconName } from '@/components/ui/Icon'

// The blocks rise in once, on the app's first screen — not on every return from a site page
let shown = false

/**
 * The Mini App's home: the greeting, «Сейчас читаем» as the dashboard's
 * формуляр, the meeting row (only once /meeting has confirmed a time still
 * ahead), the award plate (only while the year's survey is open) and the
 * actions. Site pages open inside the app; Telegram's back button returns.
 */
export default function MiniAppHome({ name }: { name: string | null }) {
  const { data: books = [], isPending: booksPending } = useBooks()
  const { data: authors = [] } = useAuthors()
  const { data: members = [] } = useMembers()
  const { data: clubStatus, isPending: statusPending } = useClubStatus()
  const { data: meeting } = useNextMeeting()
  const { data: survey } = useSurveyMeta()

  const loaded = !booksPending && !statusPending // done, even with an error — never stuck hidden
  const [animate] = useState(() => !shown)
  useEffect(() => {
    if (!loaded) return
    shown = true
    telegramWebApp()?.ready() // hand over from Telegram's loading screen
  }, [loaded])

  const currentBook = books.find(b => b.id === clubStatus?.current_book?.id)
  const readCount = books.filter(b => b.status === 'read').length
  const surveyOpen = !!survey?.opened_at && !survey.is_closed

  return (
    <div className={`miniapp-body mh${!loaded ? ' mh--waiting' : animate ? ' mh--rise' : ''}`}>
      <h1 className="miniapp-hello">Привет{name ? <>, <span className="mh-name">{name}</span></> : null}!</h1>

      {currentBook && (
        <CurrentBook
          book={currentBook}
          number={readCount}
          authorName={currentBook.author_id != null ? authors.find(a => a.id === currentBook.author_id)?.name : undefined}
          addedByMember={members.find(m => m.id === currentBook.added_by_member_id)}
          memberVisibility="visible"
        />
      )}

      {meeting && (
        <div className="mh-meeting">
          <Icon name="video" size={22} className="mh-wine" />
          <div className="mh-meeting-text">
            <div className="mh-meeting-title">Встреча</div>
            <div className="mh-muted">{formatMeetingTime(meeting.starts_at)}{meeting.zoom_url ? ' · Zoom' : ''}</div>
          </div>
          {meeting.zoom_url && (
            <button type="button" className="mh-link" onClick={() => openExternal(meeting.zoom_url!)}>
              Подключиться<Icon name="external" size={14} />
            </button>
          )}
        </div>
      )}

      {surveyOpen && survey && (
        <Link to="/survey" className="mh-award">
          <span className="mh-award-text">
            <span className="mh-award-eyebrow">Книга года {survey.year}</span>
            <span className="mh-award-title">Голосование до {formatDayMonth(survey.deadline)}</span>
            <span className="mh-muted">Любимая книга и антикнига года</span>
          </span>
          <Icon name="back" size={22} className="icon-forward mh-amber" />
        </Link>
      )}

      <div className="mh-actions">
        <Action to="/app/add" icon="plus" label="Добавить книгу" />
        <Action to="/app/recommend" icon="recs" label="Порекомендовать" />
        <Action to="/app/my" icon="books" label="Мои книги" />
        <Action to="/books" icon="menu" label="Все книги" />
      </div>

      <Link to="/dashboard" className="mh-site">Сайт клуба<Icon name="back" size={16} className="icon-forward" /></Link>
    </div>
  )
}

function Action({ to, icon, label }: { to: string; icon: IconName; label: string }) {
  return (
    <Link to={to} className="mh-action">
      <Icon name={icon} size={22} className="mh-wine" />
      {label}
    </Link>
  )
}
