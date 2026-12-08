import type { ReactNode } from 'react'

export interface BarAction {
  label: string
  onClick: () => void
  disabled?: boolean
}

/**
 * The Mini App's bottom bar: the main button in the site's look (filled
 * wine, 6px cut — never Telegram's native MainButton) and an optional quiet
 * text action under it. `children` replaces the main button (e.g. a file picker).
 */
export default function BottomBar({ main, sub, children }: { main?: BarAction; sub?: BarAction; children?: ReactNode }) {
  return (
    <div className="miniapp-bottom">
      {children ?? (main && (
        <button type="button" className="miniapp-main-button" onClick={main.onClick} disabled={main.disabled}>{main.label}</button>
      ))}
      {sub && (
        <button type="button" className="miniapp-sub-button" onClick={sub.onClick} disabled={sub.disabled}>{sub.label}</button>
      )}
    </div>
  )
}
