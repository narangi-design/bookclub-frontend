import { createContext, useContext } from 'react'

// The auth context object and its hook. The provider (state, login/logout,
// token check) lives in ./AuthContext.tsx — split so that file exports only
// a component and fast refresh keeps working.

export interface AuthUser {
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

export interface AuthContextType {
  isAuthed: boolean
  isLoading: boolean
  hasToken: boolean
  user: AuthUser | null
  login: (user: AuthUser, token: string) => void
  logout: () => void
  updateUser: (user: AuthUser) => void
}

export const AuthContext = createContext<AuthContextType | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
