import { createContext, useContext, useState, useEffect, useCallback, useMemo, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
const TOKEN_KEY = 'bookclub_token'

// Queries holding one member's private data (the authGet endpoints): dropped
// on login, logout and a rejected token, so the next person on this browser
// never sees them — public ones (books, polls, …) stay cached. Keep in sync
// with the auth-only hooks in src/hooks.
const PRIVATE_QUERY_KEYS = ['members', 'recommendations', 'surveyResponse', 'tiebreakVote']

interface AuthUser {
  user_id: number
  name: string
  auth_method: 'password' | 'telegram'
  // The club member behind this session, resolved the same way regardless
  // of auth_method — null means this login isn't recognized as a member
  // (e.g. a password account with no matching Telegram identity yet).
  // Member-gated features (the survey, etc.) should check this, never
  // auth_method directly.
  member_id: number | null
}

interface AuthContextType {
  isAuthed: boolean
  isLoading: boolean
  hasToken: boolean
  user: AuthUser | null
  login: (user: AuthUser, token: string) => void
  logout: () => void
  updateUser: (user: AuthUser) => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(() => !!localStorage.getItem(TOKEN_KEY))
  const [hasToken, setHasToken] = useState(() => !!localStorage.getItem(TOKEN_KEY))
  const queryClient = useQueryClient()

  const dropPrivateData = useCallback(() => {
    for (const key of PRIVATE_QUERY_KEYS) queryClient.removeQueries({ queryKey: [key] })
  }, [queryClient])

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) return
    fetch(`${API_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.ok ? res.json() : Promise.reject())
      .then((data: AuthUser) => setUser(data))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY)
        dropPrivateData()
      })
      .finally(() => setIsLoading(false))
  }, [dropPrivateData])

  const login = useCallback((user: AuthUser, token: string) => {
    dropPrivateData()
    localStorage.setItem(TOKEN_KEY, token)
    setUser(user)
    setHasToken(true)
  }, [dropPrivateData])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    dropPrivateData()
    setUser(null)
    setHasToken(false)
  }, [dropPrivateData])

  const updateUser = useCallback((user: AuthUser) => {
    setUser(user)
  }, [])

  const value = useMemo(
    () => ({ isAuthed: user !== null, isLoading, hasToken, user, login, logout, updateUser }),
    [user, isLoading, hasToken, login, logout, updateUser]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
