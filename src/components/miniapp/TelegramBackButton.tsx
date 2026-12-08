import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { telegramWebApp } from '@/utils'

/**
 * Inside the Mini App a page has no browser back: Telegram's own back button
 * stands in for it on every screen but the app's home (/app): a step back in
 * history, or where the screen's location state says (`backTo`). Does nothing
 * on the plain site.
 */
export default function TelegramBackButton() {
  const { pathname, state } = useLocation()
  // a screen can name where back leads, e.g. home after a finished flow
  const backTo = (state as { backTo?: string } | null)?.backTo
  const navigate = useNavigate()

  useEffect(() => {
    const button = telegramWebApp()?.BackButton
    if (!button) return
    if (pathname === '/app' || pathname === '/app/') {
      button.hide()
      return
    }
    // a link opened straight into a page has no history in this tab: back goes home
    const back = () => {
      if (backTo) return navigate(backTo)
      const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
      if (idx > 0) navigate(-1)
      else navigate('/app')
    }
    button.onClick(back)
    button.show()
    return () => button.offClick(back)
  }, [pathname, backTo, navigate])

  return null
}
