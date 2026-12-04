import './NotFound.scss'
import { Link, useNavigate } from 'react-router-dom'
import stone from '@/assets/mascot/stone-question.webp'

/**
 * "Nothing here": Клубный камень, puzzled, says so in the first person
 * (`line`). For unknown addresses (NotFoundPage) and for a book/author/member
 * id that doesn't exist. «Вернуться» goes back a page — home when the link
 * was opened directly, with nothing in this tab to go back to.
 */
export default function NotFound({ line }: { line: string }) {
  const navigate = useNavigate()
  // React Router keeps the history index in history.state; 0 = first page of the tab
  const canGoBack = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0

  return (
    <div className="page not-found">
      <img className="not-found-stone" src={stone} alt="Клубный камень в недоумении" />
      <h1 className="page-title not-found-line">{line}</h1>
      <div className="not-found-links">
        <button type="button" className="not-found-back" onClick={() => (canGoBack ? navigate(-1) : navigate('/'))}>
          Вернуться
        </button>
        <Link to="/" className="not-found-link">На главную</Link>
      </div>
    </div>
  )
}
