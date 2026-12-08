import './RecommendationCard.scss'
import { Link } from 'react-router-dom'
import { formatDate } from '@/utils'
import Icon from '@/components/ui/Icon'
import Monogram from '@/components/ui/Monogram'
import TelegramText from './TelegramText'
import type { Recommendation } from '@/types'

interface Props {
  rec: Recommendation
  nameById: Record<number, string>
  /** Off on a member's profile, where the author is already the page's subject */
  showAuthor?: boolean
}

/** A message from the chat: author with a monogram, the text as a quote with a
 *  wine rule, «сохранено … · кем» under it. */
export default function RecommendationCard({ rec, nameById, showAuthor = false }: Props) {
  // no saver: written in the Mini App, where the bot posted it itself
  const savedBy = rec.saved_by_member_id != null ? nameById[rec.saved_by_member_id] : null
  const viaApp = rec.saved_by_member_id == null
  const author = nameById[rec.author_member_id] ?? 'Участник'
  return (
    <article className="rcp-item">
      <header className="rcp-head">
        {showAuthor && <Monogram name={author} size={32} />}
        <div className="rcp-who">
          {showAuthor && <Link to={`/members/${rec.author_member_id}`} className="rcp-author">{author}</Link>}
          <span className="rcp-date">{formatDate(rec.message_date)}</span>
        </div>
        <a className="rcp-source" href={rec.message_url} target="_blank" rel="noopener noreferrer">
          в чате<Icon name="external" size={13} />
        </a>
      </header>
      <TelegramText className="rcp-text" text={rec.text} entities={rec.entities} />
      <footer className="rcp-foot">
        сохранено {formatDate(rec.created_at)}
        {savedBy && <> · <span className="rcp-saver">{savedBy}</span></>}
        {viaApp && ' · через приложение'}
      </footer>
    </article>
  )
}
