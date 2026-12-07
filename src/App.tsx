import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import { QueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { AuthProvider } from '@/context/AuthContext'
import { useAuth } from '@/context/useAuth'
import Layout from '@/components/layout/Layout'
import DashboardPage from '@/pages/DashboardPage'
import BooksPage from '@/pages/BooksPage'
import BookPage from '@/pages/BookPage'
import AuthorPage from '@/pages/AuthorPage'
import AuthorsPage from '@/pages/AuthorsPage'
import MembersPage from '@/pages/MembersPage'
import MemberPage from '@/pages/MemberPage'
import PollsPage from '@/pages/PollsPage'
import StatsPage from '@/pages/StatsPage'
import LoginPage from '@/pages/LoginPage'
import SurveyPage from '@/pages/SurveyPage'
import SurveyResultsPage from '@/pages/SurveyResultsPage'
import SurveyDemoStartPage from '@/pages/SurveyDemoStartPage'
import SurveyDemoTiebreakPage from '@/pages/SurveyDemoTiebreakPage'
import SurveyDemoResultsPage from '@/pages/SurveyDemoResultsPage'
import RecommendationsPage from '@/pages/RecommendationsPage'
import AwardsPage from '@/pages/AwardsPage'
import NotFoundPage from '@/pages/NotFoundPage'
import SurveyGate from '@/components/survey/SurveyGate'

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
          <Routes>
            <Route path="/login" element={<LoginPage />} />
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
                <Route path="survey/demo-start" element={<SurveyDemoStartPage />} />
                <Route path="survey/demo-tiebreak" element={<SurveyDemoTiebreakPage />} />
                <Route path="survey/demo-results" element={<SurveyDemoResultsPage />} />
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
        </BrowserRouter>
      </AuthProvider>
    </PersistQueryClientProvider>
  )
}
