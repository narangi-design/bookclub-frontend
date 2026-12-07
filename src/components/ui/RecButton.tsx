import './RecButton.scss'
import Icon from './Icon'

type Variant = 'badge' | 'square' | 'full'

interface Props {
  url: string
  /** badge — corner of a cover tile, expands on hover; square — table row;
   *  full — book page, profile, «Сейчас читаем». Same triangle, same words. */
  variant?: Variant
  small?: boolean
}

export default function RecButton({ url, variant = 'full', small }: Props) {
  const common = {
    href: url,
    target: '_blank',
    rel: 'noopener noreferrer',
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
  }
  if (variant === 'full') {
    return (
      <a {...common} className="rec rec--full">
        <Icon name="play" size={14} stroke={1.6} />Запись в чате<Icon name="external" size={13} className="rec-ext" />
      </a>
    )
  }
  if (variant === 'square') {
    return (
      <a {...common} className="rec rec--square" title="Запись в чате" aria-label="Запись в чате">
        <Icon name="play" size={15} stroke={1.6} />
      </a>
    )
  }
  return (
    <a {...common} className={`rec rec--badge${small ? ' rec--badge-sm' : ''}`} aria-label="Запись в чате">
      <span className="rec-plate">
        <Icon name="play" size={small ? 14 : 17} stroke={1.6} />
        <span className="rec-label">Запись в чате<Icon name="external" size={13} stroke={1.6} /></span>
      </span>
    </a>
  )
}
