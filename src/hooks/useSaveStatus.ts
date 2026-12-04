import { useRef, useState } from 'react'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

/** Shortest time "Секунду…" stays up, so even an instant save visibly does something */
const MIN_SAVING_MS = 700

/**
 * Drives a save button's feedback: `run(promise)` shows 'saving' for at
 * least MIN_SAVING_MS, then 'saved' or 'error'. A newer run wins over an
 * older one still in flight.
 */
export function useSaveStatus(initial: SaveStatus = 'idle') {
  const [status, setStatus] = useState<SaveStatus>(initial)
  const latest = useRef(0)

  async function run(save: Promise<unknown>) {
    const id = ++latest.current
    setStatus('saving')
    const minDelay = new Promise(resolve => setTimeout(resolve, MIN_SAVING_MS))
    let ok = true
    try {
      await Promise.all([save, minDelay])
    } catch {
      ok = false
      await minDelay
    }
    if (id === latest.current) setStatus(ok ? 'saved' : 'error')
  }

  return { status, run }
}
