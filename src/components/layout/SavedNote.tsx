import './SavedNote.scss'
import type { ReactNode } from 'react'
import type { SaveStatus } from '@/hooks'

/**
 * The one look for "your answer/vote is saved" confirmations: green, a
 * check mark in front. Position and alignment come from the caller's class.
 */
export default function SavedNote({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={`saved-note${className ? ` ${className}` : ''}`} role="status">{children}</p>
}

/**
 * A save's feedback in one spot: «Секунду…» while it runs (see
 * useSaveStatus), then `saved` as a SavedNote, or `error` in wine
 */
export function SaveStatusNote({ status, saved, error, className }: {
  status: SaveStatus
  saved: ReactNode
  error?: ReactNode
  className?: string
}) {
  const cls = className ? ` ${className}` : ''
  if (status === 'saving') return <p className={`saved-note saved-note--pending${cls}`} role="status">Секунду…</p>
  if (status === 'saved') return <SavedNote className={className}>{saved}</SavedNote>
  if (status === 'error' && error) return <p className={`saved-note saved-note--error${cls}`} role="alert">{error}</p>
  return null
}
