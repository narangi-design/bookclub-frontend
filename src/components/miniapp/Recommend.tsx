import './Recommend.scss'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAddRecommendation, useRecommendations, useRemoveMyRecommendation } from '@/hooks'
import { useAuth } from '@/context/useAuth'
import { formatDate, openExternal } from '@/utils'
import type { Recommendation } from '@/types'
import BottomBar from './BottomBar'
import ConfirmDialog, { RemoveButton } from './ConfirmDialog'

const MAX = 3500 // the api's cap — the bot's post wraps the text, Telegram stops at 4096

/**
 * «Порекомендовать»: one free field — a book, a film, an article, anything.
 * Below it, live, how the stone will post it in the club chat and how the
 * site will show it. «Отправить в чат» posts and saves at once; nothing is
 * saved before. Under it, the member's own recommendations written here —
 * theirs to take back (✕ → confirm → the stone deletes its post). Ones others
 * saved from the chat with /recommend aren't listed: those stay.
 */
export default function Recommend({ name }: { name: string | null }) {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const add = useAddRecommendation()
  const shown = text.trim()

  if (add.isSuccess) {
    return (
      <>
        <div className="miniapp-body rc">
          <div>
            <h1 className="rc-title">Готово</h1>
            <p className="rc-sub">Камень написал в чат и записал на сайт</p>
          </div>
          <ChatPost name={name} text={shown} />
        </div>
        <BottomBar
          main={{ label: 'Открыть пост в чате', onClick: () => openExternal(add.data.message_url) }}
          sub={{ label: 'Все рекомендации', onClick: () => navigate('/recommendations') }}
        />
      </>
    )
  }

  return (
    <>
      <div className="miniapp-body rc">
        <div>
          <h1 className="rc-title">Порекомендовать</h1>
          <p className="rc-sub">Книга, фильм, статья — что угодно</p>
        </div>
        <label className="rc-field">
          <span className="rc-label">Что советуешь?</span>
          <textarea className="rc-input" value={text} rows={5} maxLength={MAX} autoFocus
            placeholder="Например: а вы знаете у Левонтиной книжку «Русский со словарём»?"
            onChange={e => setText(e.target.value)} />
          {text.length > MAX - 300 && <span className="rc-muted">{text.length} из {MAX}</span>}
        </label>

        {shown && (
          <>
            <div className="rc-label">Камень напишет в чате</div>
            <ChatPost name={name} text={shown} />
            <div className="rc-label">На сайте</div>
            <div className="rc-card">
              <div className="rc-card-head"><span className="rc-name">{name ?? 'ты'}</span></div>
              <p className="rc-quote">{shown}</p>
              <div className="rc-muted">сохранено {formatDate(new Date().toISOString())} · через приложение</div>
            </div>
          </>
        )}
        {add.isError && <p className="rc-error">{add.error.message || 'Не получилось'}. Попробуй ещё раз.</p>}
        <MyRecommendations />
      </div>
      <BottomBar main={{ label: add.isPending ? 'Отправляю…' : 'Отправить в чат', onClick: () => add.mutate(shown), disabled: !shown || add.isPending }} />
    </>
  )
}

/** The stone's post as the club sees it */
function ChatPost({ name, text }: { name: string | null; text: string }) {
  return (
    <div className="rc-post">
      <div className="rc-post-from">Книжный клуб</div>
      <p><span className="rc-name">{name ?? 'Ты'}</span> советует:</p>
      <blockquote>{text}</blockquote>
      <p>Записал в рекомендации на сайте.</p>
      <div className="rc-post-button">Все рекомендации</div>
    </div>
  )
}

/** The member's own recommendations written in the app, newest first, each removable */
function MyRecommendations() {
  const { user } = useAuth()
  const { data: recs = [] } = useRecommendations()
  const [removing, setRemoving] = useState<Recommendation | null>(null)
  const [postStayed, setPostStayed] = useState(false) // removed from the site, the chat post untouched

  const mine = recs
    .filter(r => user?.member_id != null && r.author_member_id === user.member_id && r.saved_by_member_id == null)
    .sort((a, b) => b.message_date.localeCompare(a.message_date))
  if (mine.length === 0 && !postStayed) return null

  return (
    <section className="rc-mine">
      <h2 className="rc-mine-title">Твои рекомендации из приложения</h2>
      {postStayed && <p className="rc-error">Рекомендацию убрали с сайта, а пост в чате остался — тронуть его не получилось.</p>}
      <div className="rc-list">
        {mine.map(r => (
          <div key={r.id} className="rc-row">
            <button type="button" className="rc-row-link" onClick={() => openExternal(r.message_url)} aria-label="Открыть пост в чате" />
            <div className="rc-row-text">
              <div className="rc-row-quote">{r.text}</div>
              <div className="rc-muted">{formatDate(r.message_date)}</div>
            </div>
            <RemoveButton label="Убрать рекомендацию" onClick={() => setRemoving(r)} />
          </div>
        ))}
      </div>
      {removing && <ConfirmRemove rec={removing} onClose={() => setRemoving(null)}
        onRemoved={removed => { setPostStayed(!removed); setRemoving(null) }} />}
    </section>
  )
}

function ConfirmRemove({ rec, onClose, onRemoved }: { rec: Recommendation; onClose: () => void; onRemoved: (postRemoved: boolean) => void }) {
  const remove = useRemoveMyRecommendation()
  return (
    <ConfirmDialog
      title="Убрать рекомендацию?"
      note="Камень удалит свой пост в чате. Если посту больше двух суток, Telegram удалить не даст — тогда камень заменит его текст на «Эту рекомендацию убрали с сайта»."
      error={remove.isError ? remove.error.message || 'Не получилось убрать' : null}
      pending={remove.isPending}
      confirm={['Убрать', 'Убираю…']}
      cancel="Оставить"
      onConfirm={() => remove.mutate(rec.id, { onSuccess: r => onRemoved(r.post_removed) })}
      onClose={onClose}
    >
      <p className="rc-quote rc-quote-clamp">{rec.text}</p>
    </ConfirmDialog>
  )
}
