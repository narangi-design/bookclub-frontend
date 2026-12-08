// The Telegram Mini App (/app): the bits of Telegram's WebApp object it uses,
// and how it greets a member.

/** The user Telegram hands the Mini App (initDataUnsafe.user) — for display only, the api checks the signed initData */
export interface WebAppUser {
  id: number
  first_name?: string
  last_name?: string
  username?: string
}

/** The part of window.Telegram.WebApp the Mini App uses */
export interface TelegramWebApp {
  initData: string
  initDataUnsafe: { user?: WebAppUser }
  ready: () => void
  expand: () => void
  close: () => void
  setHeaderColor?: (color: string) => void
  setBackgroundColor?: (color: string) => void
  openLink?: (url: string) => void
  openTelegramLink?: (url: string) => void
  BackButton?: {
    show: () => void
    hide: () => void
    onClick: (cb: () => void) => void
    offClick: (cb: () => void) => void
  }
}

declare global {
  interface Window { Telegram?: { WebApp?: TelegramWebApp } }
}

/** Telegram's WebApp when the page runs as the Mini App (it has signed launch data), else null */
export function telegramWebApp(): TelegramWebApp | null {
  const app = window.Telegram?.WebApp
  return app?.initData ? app : null
}

/** Open a link from the Mini App: t.me inside Telegram, the rest in the browser — a webview tab can't go back */
export function openExternal(url: string): void {
  const app = telegramWebApp()
  if (app?.openTelegramLink && /^https:\/\/t\.me\//.test(url)) app.openTelegramLink(url)
  else if (app?.openLink) app.openLink(url)
  else window.open(url, '_blank', 'noopener')
}

/** The name the Mini App greets with: the first name first, the @nick only when there is none */
export function greetingName(user: WebAppUser | undefined): string | null {
  const first = user?.first_name?.trim()
  if (first) return first
  return user?.username ? `@${user.username}` : null
}

/** How the bot names the member in its chat posts: @username, else the first name */
export function chatName(user: WebAppUser | undefined): string | null {
  if (user?.username) return `@${user.username}`
  return user?.first_name?.trim() || null
}

// The club lives on Moscow time — the bot announces meetings and deadlines in it
const MSK = 'Europe/Moscow'

/** A meeting's time as the bot announces it: «воскресенье, 14 декабря, 19:00 (мск)» */
export function formatMeetingTime(iso: string): string {
  const date = new Date(iso)
  const day = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: MSK }).format(date)
  const time = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: MSK }).format(date)
  return `${day}, ${time} (мск)`
}

/** Day and month on Moscow time, no year: «8 января» */
export function formatDayMonth(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: MSK }).format(new Date(iso))
}
