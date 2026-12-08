import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import { QueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { AuthProvider } from '@/context/AuthContext'
import { useAuth } from '@/context/useAuth'
import Layout from '@/components/layout/Layout'
import DashboardPage from '@/pages/DashboardPage'
import LoginPage from '@/pages/LoginPage'
import NotFoundPage from '@/pages/NotFoundPage'
import SurveyGate from '@/components/survey/SurveyGate'
import TelegramBackButton from '@/components/miniapp/TelegramBackButton'

// Every other page is its own chunk, fetched on first visit — the stats page
// alone brings Recharts. Layout's <Suspense> keeps the header while one loads.
const BooksPage           = lazy(() => import('@/pages/BooksPage'))
const BookPage            = lazy(() => import('@/pages/BookPage'))
const AuthorsPage         = lazy(() => import('@/pages/AuthorsPage'))
const AuthorPage          = lazy(() => import('@/pages/AuthorPage'))
const MembersPage         = lazy(() => import('@/pages/MembersPage'))
const MemberPage          = lazy(() => import('@/pages/MemberPage'))
const PollsPage           = lazy(() => import('@/pages/PollsPage'))
const StatsPage           = lazy(() => import('@/pages/StatsPage'))
const SurveyPage          = lazy(() => import('@/pages/SurveyPage'))
const SurveyResultsPage   = lazy(() => import('@/pages/SurveyResultsPage'))
const RecommendationsPage = lazy(() => import('@/pages/RecommendationsPage'))
const AwardsPage          = lazy(() => import('@/pages/AwardsPage'))
const MiniAppPage         = lazy(() => import('@/pages/MiniAppPage'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 60 * 24, // 24h — сколько кеш живёт в localStorage
      staleTime: 1000 * 60 * 5,    // 5min — когда данные считаются устаревшими
    },
  },
})

const persister = createSyncStoragePersister({ storage: window.localStorage })

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function PrivateRoute() {
  const { isAuthed, isLoading } = useAuth()
  const location = useLocation()
  if (isLoading) return null
  return isAuthed ? <Outlet /> : <Navigate to="/login" state={{ from: location.pathname }} replace />
}

export default function App() {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister }}>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <TelegramBackButton />
          <Suspense fallback={null}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            {/* the Telegram Mini App — its own screen, no site header */}
            <Route path="/app/*" element={<MiniAppPage />} />
            <Route path="/" element={<Layout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="books" element={<BooksPage />} />
              <Route path="books/:id" element={<BookPage />} />
              <Route path="authors" element={<AuthorsPage />} />
              <Route path="authors/:id" element={<AuthorPage />} />
              <Route path="polls" element={<PollsPage />} />
              <Route path="awards" element={<AwardsPage />} />
              {/* hidden behind Клубный камень's "coming soon" until /survey_start opens it */}
              <Route element={<SurveyGate />}>
                <Route path="survey/results" element={<SurveyResultsPage />} />
                <Route element={<PrivateRoute />}>
                  <Route path="survey" element={<SurveyPage />} />
                </Route>
              </Route>
              <Route element={<PrivateRoute />}>
                <Route path="members" element={<MembersPage />} />
                <Route path="members/:id" element={<MemberPage />} />
                <Route path="stats" element={<StatsPage />} />
                <Route path="recommendations" element={<RecommendationsPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </PersistQueryClientProvider>
  )
}
