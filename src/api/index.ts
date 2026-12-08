import type { ClubStatus, Member, Book, Poll, PollVote, AwardVote, AwardEvent, Author, SurveyMeta, SurveyResponse, Tiebreak, Recommendation, NextMeeting } from '@/types'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
const TOKEN_KEY = 'bookclub_token'

// Every helper throws on a non-OK response: an error body ({ detail }) must
// never land in the query cache as if it were data
async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`)
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}

async function authGet<T>(path: string): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY)
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}

async function authPut<T>(path: string, body: unknown): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY)
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}

export function fetchMembers(): Promise<Member[]> {
  return authGet('/api/members')
}

export function fetchRecommendations(): Promise<Recommendation[]> {
  return authGet('/api/recommendations')
}

/** Members only — it carries the club's Zoom link */
export async function fetchNextMeeting(): Promise<NextMeeting | null> {
  const { meeting } = await authGet<{ meeting: NextMeeting | null }>('/api/meetings/next')
  return meeting
}

export function fetchBooks(): Promise<Book[]> {
  return get('/api/books')
}

/** The current book and what the club is doing now — the api's one definition */
export function fetchClubStatus(): Promise<ClubStatus> {
  return get('/api/club-status')
}

export function fetchPolls(): Promise<Poll[]> {
  return get('/api/polls')
}

export function fetchPollVotes(): Promise<PollVote[]> {
  return get('/api/poll-votes')
}

export function fetchAwardVotes(): Promise<AwardVote[]> {
  return get('/api/award-votes')
}

export function fetchAwardEvents(): Promise<AwardEvent[]> {
  return get('/api/award-events')
}

export function fetchAuthors(): Promise<Author[]> {
  return get('/api/authors')
}

export function fetchSurveyMeta(): Promise<SurveyMeta> {
  return get('/api/survey/meta')
}

export function fetchSurveyCandidates(): Promise<Book[]> {
  return get('/api/survey/candidates')
}

export function fetchSurveyResponse(): Promise<SurveyResponse> {
  return authGet('/api/survey/response')
}

export function submitSurveyResponse(data: SurveyResponse): Promise<{ ok: true }> {
  return authPut('/api/survey/response', data)
}

export function fetchSurveyOpenTexts(year?: number): Promise<string[]> {
  return get(year ? `/api/survey/open-texts?year=${year}` : '/api/survey/open-texts')
}

/** null when the year's "Книга года" has no second round */
export function fetchTiebreak(): Promise<Tiebreak | null> {
  return get('/api/survey/tiebreak')
}

export function fetchTiebreakVote(): Promise<{ book_id: number | null }> {
  return authGet('/api/survey/tiebreak/vote')
}

export function submitTiebreakVote(book_id: number): Promise<{ ok: true }> {
  return authPut('/api/survey/tiebreak/vote', { book_id })
}

/** What the api's logins return: the JWT and who it belongs to */
export interface Session {
  access_token: string
  user_id: number
  name: string
  member_id: number | null
}

/**
 * The Mini App's login with its signed initData. Not a throwing helper: the
 * caller needs the status — 403 means "not in the club chat", its own screen.
 */
export async function loginWithWebAppInitData(initData: string): Promise<{ session: Session } | { status: number; detail: string | null }> {
  const res = await fetch(`${BASE_URL}/api/auth/telegram-webapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ init_data: initData }),
  })
  if (res.ok) return { session: await res.json() }
  const body = await res.json().catch(() => ({}))
  return { status: res.status, detail: body.detail ?? null }
}
