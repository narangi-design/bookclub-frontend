import './MiniAppPage.scss'
import { useEffect, useRef, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/useAuth'
import { loginWithWebAppInitData } from '@/api'
import { chatName, greetingName, telegramWebApp, type TelegramWebApp } from '@/utils'
import MiniAppHome from '@/components/miniapp/MiniAppHome'
import AddBook from '@/components/miniapp/AddBook'
import MyBooks from '@/components/miniapp/MyBooks'
import Recommend from '@/components/miniapp/Recommend'
import BottomBar from '@/components/miniapp/BottomBar'
import StoneScreen from '@/components/miniapp/StoneScreen'
import stone from '@/assets/mascot/stone.webp'
import stoneSweat from '@/assets/mascot/stone-sweat.webp'

// Our copy of https://telegram.org/js/telegram-web-app.js (public/): a member
// behind a proxy that can't reach telegram.org must still get in. Refresh it
// now and then from that URL.
const SDK_URL = '/telegram-web-app.js'
// Telegram puts the launch data in the URL itself — so we know we're inside it
// even if the SDK never arrives
const LAUNCHED_BY_TELEGRAM = location.hash.includes('tgWebAppData')
const SDK_TIMEOUT_MS = 10000
const CREAM = '#FAF7F2'
// Telegram's loading screen stays at most this long, even if the home's data is slow
const READY_CAP_MS = 3000

// One load per page: StrictMode runs effects twice, and the SDK reads the
// launch parameters from the URL once, on load.
let sdk: Promise<TelegramWebApp | null> | null = null
function loadTelegramSdk(): Promise<TelegramWebApp | null> {
  sdk ??= new Promise(resolve => {
    if (window.Telegram?.WebApp) return resolve(window.Telegram.WebApp)
    const script = document.createElement('script')
    script.src = SDK_URL
    script.onload = () => resolve(window.Telegram?.WebApp ?? null)
    script.onerror = () => resolve(null)
    setTimeout(() => resolve(window.Telegram?.WebApp ?? null), SDK_TIMEOUT_MS) // never hang on a blank screen
    document.head.appendChild(script)
  })
  return sdk
}

type State =
  | { kind: 'loading' }
  | { kind: 'outside' }           // opened in a browser, not from Telegram
  | { kind: 'not-member' }        // Telegram user, but not in the club chat
  | { kind: 'error'; detail: string }
  | { kind: 'ready'; name: string | null; chatName: string | null } // greeting; how the bot's posts name them

// Where the launch ended, kept for the page's life: going to a site page and
// back remounts this component, and must not log in again.
let outcome: State | null = null

/**
 * The Telegram Mini App (t.me/EliteBookClubBot/app → /app). Logs in by
 * itself with the signed initData Telegram hands it — no login screen —
 * then shows the app.
 */
export default function MiniAppPage() {
  const [state, setState] = useState<State>(() => outcome ?? { kind: 'loading' })
  const { login } = useAuth()
  const queryClient = useQueryClient()
  const started = useRef(false)

  useEffect(() => {
    if (outcome || started.current) return
    started.current = true
    const finish = (s: State) => { outcome = s; setState(s) }

    loadTelegramSdk().then(async app => {
      if (!app?.initData) {
        return LAUNCHED_BY_TELEGRAM
          ? setState({ kind: 'error', detail: 'Не получилось загрузиться — похоже, мешает сеть или прокси' })
          : finish({ kind: 'outside' })
      }
      // ready() comes later — Telegram keeps its own loading screen until the
      // first screen has its content (MiniAppHome), or the cap below
      setTimeout(() => app.ready(), READY_CAP_MS)
      app.expand()
      app.setHeaderColor?.(CREAM)
      app.setBackgroundColor?.(CREAM)

      const result = await loginWithWebAppInitData(app.initData)
      if ('session' in result) {
        const { session } = result
        login({ user_id: session.user_id, name: session.name, auth_method: 'telegram', member_id: session.member_id }, session.access_token)
        await queryClient.invalidateQueries()
        finish({ kind: 'ready', name: greetingName(app.initDataUnsafe.user), chatName: chatName(app.initDataUnsafe.user) })
      } else if (result.status === 403) {
        app.ready()
        finish({ kind: 'not-member' })
      } else {
        // not kept: reopening the screen tries again
        app.ready()
        setState({ kind: 'error', detail: result.detail ?? 'Не получилось войти' })
      }
    })
  }, [login, queryClient])

  const close = () => telegramWebApp()?.close()

  return (
    <div className="miniapp">
      {state.kind === 'loading' && <div className="miniapp-loading" aria-label="Загрузка" />}

      {state.kind === 'outside' && (
        <StoneScreen image={stone} title="Я открываюсь из Telegram">
          Это мини-приложение клуба — найди меня в чате по ссылке t.me/EliteBookClubBot/app. А сайт клуба — <a href="/">здесь</a>.
        </StoneScreen>
      )}

      {state.kind === 'not-member' && (
        <StoneScreen image={stoneSweat} title="Это приложение для участников клуба" bottom={<BottomBar main={{ label: 'Закрыть', onClick: close }} />}>
          Я пускаю сюда только тех, кто состоит в чате книжного клуба. Если ты из клуба — попроси добавить тебя в чат и открой меня снова.
        </StoneScreen>
      )}

      {state.kind === 'error' && (
        <StoneScreen image={stoneSweat} title="Не получилось войти" bottom={<BottomBar main={{ label: 'Закрыть', onClick: close }} />}>
          {state.detail}. Закрой меня и открой снова — обычно это помогает.
        </StoneScreen>
      )}

      {state.kind === 'ready' && (
        <Routes>
          <Route index element={<MiniAppHome name={state.name} />} />
          <Route path="add" element={<AddBook name={state.chatName} />} />
          <Route path="my" element={<MyBooks />} />
          <Route path="recommend" element={<Recommend name={state.chatName} />} />
          <Route path="*" element={
            <StoneScreen image={stone} title="Тут пусто">Такого экрана в приложении нет.</StoneScreen>
          } />
        </Routes>
      )}
    </div>
  )
}
