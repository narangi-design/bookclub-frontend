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
}

/** The name the Mini App greets with: the first name first, the @nick only when there is none */
export function greetingName(user: WebAppUser | undefined): string | null {
  const first = user?.first_name?.trim()
  if (first) return first
  return user?.username ? `@${user.username}` : null
}
