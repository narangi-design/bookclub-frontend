import './MiniAppPage.scss'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Route, Routes } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/useAuth'
import { loginWithWebAppInitData } from '@/api'
import { greetingName, telegramWebApp, type TelegramWebApp } from '@/utils'
import MiniAppHome from '@/components/miniapp/MiniAppHome'
import stone from '@/assets/mascot/stone.webp'
import stoneSweat from '@/assets/mascot/stone-sweat.webp'

const SDK_URL = 'https://telegram.org/js/telegram-web-app.js'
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
    document.head.appendChild(script)
  })
  return sdk
}

type State =
  | { kind: 'loading' }
  | { kind: 'outside' }           // opened in a browser, not from Telegram
  | { kind: 'not-member' }        // Telegram user, but not in the club chat
  | { kind: 'error'; detail: string }
  | { kind: 'ready'; name: string | null }

// Where the launch ended, kept for the page's life: going to a site page and
// back remounts this component, and must not log in again.
let outcome: State | null = null

/**
 * The Telegram Mini App (t.me/EliteBookClubBot/app → /app). Logs in by
 * itself with the signed initData Telegram hands it — no login screen —
 * then shows the app. «Добавить книгу» and «Мои книги» are stubs for now.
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
      if (!app?.initData) return finish({ kind: 'outside' })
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
        finish({ kind: 'ready', name: greetingName(app.initDataUnsafe.user) })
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
        <StoneScreen image={stoneSweat} title="Это приложение для участников клуба" action={{ label: 'Закрыть', onClick: close }}>
          Я пускаю сюда только тех, кто состоит в чате книжного клуба. Если ты из клуба — попроси добавить тебя в чат и открой меня снова.
        </StoneScreen>
      )}

      {state.kind === 'error' && (
        <StoneScreen image={stoneSweat} title="Не получилось войти" action={{ label: 'Закрыть', onClick: close }}>
          {state.detail}. Закрой меня и открой снова — обычно это помогает.
        </StoneScreen>
      )}

      {state.kind === 'ready' && (
        <Routes>
          <Route index element={<MiniAppHome name={state.name} />} />
          <Route path="*" element={
            <StoneScreen image={stone} title="Скоро будет">Этот экран ещё рисуется. Пока — через бота: /add и /my_books.</StoneScreen>
          } />
        </Routes>
      )}
    </div>
  )
}

function StoneScreen({ image, title, children, action }: {
  image: string
  title: string
  children: ReactNode
  action?: { label: string; onClick: () => void }
}) {
  return (
    <>
      <div className="miniapp-body miniapp-stone-screen">
        <div className="miniapp-stone-wrap">
          <img className="miniapp-stone" src={image} alt="Клубный камень" />
          <span className="miniapp-stone-shadow" aria-hidden="true" />
        </div>
        <h1 className="miniapp-say-title">{title}</h1>
        <p className="miniapp-say-text">{children}</p>
      </div>
      {action && (
        <div className="miniapp-bottom">
          <button type="button" className="miniapp-main-button" onClick={action.onClick}>{action.label}</button>
        </div>
      )}
    </>
  )
}
