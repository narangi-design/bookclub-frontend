import './ConfirmDialog.scss'
import type { ReactNode } from 'react'
import Icon from '@/components/ui/Icon'

interface Props {
  title: string
  /** e.g. the cover, left of the title */
  aside?: ReactNode
  children: ReactNode
  /** muted line under the text — what the bot will do in the chat */
  note?: string
  error?: string | null
  pending: boolean
  confirm: [label: string, pendingLabel: string]
  cancel: string
  onConfirm: () => void
  onClose: () => void
}

/** The Mini App's «are you sure» — a removal, with what it will do in the chat */
export default function ConfirmDialog({ title, aside, children, note, error, pending, confirm, cancel, onConfirm, onClose }: Props) {
  return (
    <div className="cd-overlay" onClick={() => !pending && onClose()}>
      <div className="cd-modal" role="dialog" aria-modal="true" aria-labelledby="cd-title" onClick={e => e.stopPropagation()}>
        <div className="cd-head">
          {aside}
          <h2 id="cd-title" className="cd-title">{title}</h2>
        </div>
        <div className="cd-text">{children}</div>
        {note && <p className="cd-text cd-note">{note}</p>}
        {error && <p className="cd-error">{error}</p>}
        <div className="cd-actions">
          <button type="button" className="miniapp-main-button" disabled={pending} onClick={onConfirm}>
            {pending ? confirm[1] : confirm[0]}
          </button>
          <button type="button" className="cd-secondary" disabled={pending} onClick={onClose}>{cancel}</button>
        </div>
      </div>
    </div>
  )
}

/** A row's ✕, above the row's own link; `label` says what it removes */
export function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="cd-remove" onClick={onClick} aria-label={label}>
      <span><Icon name="close" size={16} /></span>
    </button>
  )
}
