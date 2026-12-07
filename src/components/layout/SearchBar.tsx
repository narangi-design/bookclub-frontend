import './SearchBar.scss'
import Icon from '@/components/ui/Icon'

interface Props {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  count?: number
}

export default function SearchBar({ value, onChange, placeholder = 'Поиск…', count }: Props) {
  return (
    <div className="search-bar">
      <label className="search-bar-field">
        <Icon name="search" size={18} className="search-bar-icon" />
        <input
          type="search"
          className="search-bar-input"
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
        />
        {value && (
          <button type="button" className="search-bar-clear" onClick={() => onChange('')} aria-label="Очистить">
            <Icon name="close" size={16} />
          </button>
        )}
      </label>
      {count !== undefined && <span className="search-bar-count">{count}</span>}
    </div>
  )
}
