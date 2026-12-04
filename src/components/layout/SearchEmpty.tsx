import './SearchEmpty.scss'
import stone from '@/assets/mascot/stone-sweat.webp'

interface Props {
  /** Клубный камень's line, in the first person */
  line: string
  /** Clears the search; the button shows only when there is one */
  onReset?: () => void
}

/** Live search or a filter found nothing: Клубный камень in place of the list */
export default function SearchEmpty({ line, onReset }: Props) {
  return (
    <div className="search-empty">
      <img className="search-empty-stone" src={stone} alt="Клубный камень в смущении" />
      <p className="search-empty-line">{line}</p>
      {onReset && (
        <button type="button" className="search-empty-reset" onClick={onReset}>Сбросить поиск</button>
      )}
    </div>
  )
}
