import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchMembers, fetchBooks, fetchClubStatus, fetchPolls, fetchPollVotes, fetchAwardVotes, fetchAwardEvents, fetchAuthors,
  fetchSurveyMeta, fetchSurveyCandidates, fetchSurveyResponse, submitSurveyResponse,
  fetchSurveyOpenTexts, fetchTiebreak, fetchTiebreakVote, submitTiebreakVote, fetchRecommendations, fetchNextMeeting,
  fetchDuplicateBook, addBook, searchCovers, saveCoverRef, uploadCover, announceBook, removeMyBook, addRecommendation, removeMyRecommendation,
} from '@/api'
import { useAuth } from '@/context/useAuth'
import type { CoverCandidate, MemberVisibility, SurveyResponse } from '@/types'

export { usePageTitle } from './usePageTitle'
export { useSaveStatus, type SaveStatus } from './useSaveStatus'
export { useSort, type SortState } from './useSort'

export function useMemberVisibility(): MemberVisibility {
  const { hasToken } = useAuth()
  return hasToken ? 'visible' : 'blur'
}

export function useMembers() {
  return useQuery({ queryKey: ['members'], queryFn: fetchMembers })
}

export function useRecommendations() {
  return useQuery({ queryKey: ['recommendations'], queryFn: fetchRecommendations })
}

/** The next meeting (members only); rechecked on mount — a /meeting can set or move it any time */
export function useNextMeeting() {
  const { isAuthed } = useAuth()
  return useQuery({ queryKey: ['nextMeeting'], queryFn: fetchNextMeeting, enabled: isAuthed, staleTime: 0 })
}

export function useBooks() {
  return useQuery({ queryKey: ['books'], queryFn: fetchBooks })
}

export function useClubStatus() {
  return useQuery({ queryKey: ['clubStatus'], queryFn: fetchClubStatus })
}

export function usePolls() {
  return useQuery({ queryKey: ['polls'], queryFn: fetchPolls })
}

export function usePollVotes() {
  return useQuery({ queryKey: ['pollVotes'], queryFn: fetchPollVotes })
}

export function useAwardVotes() {
  return useQuery({ queryKey: ['awardVotes'], queryFn: fetchAwardVotes })
}

export function useAwardEvents() {
  return useQuery({ queryKey: ['awardEvents'], queryFn: fetchAwardEvents })
}

export function useAuthors() {
  return useQuery({ queryKey: ['authors'], queryFn: fetchAuthors })
}

export function useSurveyMeta() {
  // always rechecked on mount: whether the survey is open can change any moment (/survey_start)
  return useQuery({ queryKey: ['surveyMeta'], queryFn: fetchSurveyMeta, staleTime: 0 })
}

export function useSurveyCandidates() {
  return useQuery({ queryKey: ['surveyCandidates'], queryFn: fetchSurveyCandidates })
}

export function useSurveyResponse() {
  const { isAuthed } = useAuth()
  return useQuery({ queryKey: ['surveyResponse'], queryFn: fetchSurveyResponse, enabled: isAuthed })
}

export function useSubmitSurveyResponse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: SurveyResponse) => submitSurveyResponse(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['surveyResponse'] }),
  })
}

/** The survey's open texts: the current year's by default, or a past year's */
export function useSurveyOpenTexts(year?: number) {
  return useQuery({ queryKey: ['surveyOpenTexts', year ?? 'current'], queryFn: () => fetchSurveyOpenTexts(year) })
}

export function useTiebreak() {
  return useQuery({ queryKey: ['tiebreak'], queryFn: fetchTiebreak })
}

export function useTiebreakVote() {
  const { isAuthed } = useAuth()
  return useQuery({ queryKey: ['tiebreakVote'], queryFn: fetchTiebreakVote, enabled: isAuthed })
}

export function useSubmitTiebreakVote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: submitTiebreakVote,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tiebreakVote'] }),
  })
}

// ── Mini App: adding a book ──

/** The active book a title would duplicate — for an already debounced title, off below two letters */
export function useDuplicateBook(title: string) {
  const { isAuthed } = useAuth()
  const t = title.trim()
  return useQuery({
    queryKey: ['duplicateBook', t.toLowerCase()],
    queryFn: () => fetchDuplicateBook(t),
    enabled: isAuthed && t.length >= 2,
    staleTime: 30_000,
  })
}

/** Cover candidates for the title and author typed so far (Google Books, then LitRes — LitRes can take ~10 s) */
export function useCoverSearch(title: string, author: string) {
  return useQuery({
    queryKey: ['coverSearch', title, author],
    queryFn: () => searchCovers(title, author),
    enabled: title.trim() !== '',
    staleTime: Infinity,
    retry: false,
  })
}

export interface SubmittedBook {
  bookId: number
  coverUrl: string | null
  /** the cover was picked but couldn't be saved — the book went without it */
  coverFailed: boolean
  /** the chat post's link; null when the bot couldn't post (retry with useAnnounceBook) */
  messageUrl: string | null
}

/**
 * The member confirmed the post: only now is anything saved — the book
 * (refused as a duplicate → `{ exists }`), then its cover, then the bot's
 * post. Past the book itself nothing undoes it: a cover or post failure is
 * reported, not thrown, so a retry can't add the book twice.
 */
export function useSubmitBook() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ title, author, cover }: { title: string; author: string; cover: CoverCandidate | Blob | null }):
      Promise<SubmittedBook | { exists: string }> => {
      const added = await addBook(title, author)
      if ('exists' in added) return { exists: added.existing_title }
      const bookId = added.book_id
      let coverUrl: string | null = null
      let coverFailed = false
      if (cover) {
        try {
          coverUrl = (cover instanceof Blob ? await uploadCover(bookId, cover) : await saveCoverRef(bookId, cover)).cover_url
        } catch {
          coverFailed = true
        }
      }
      const messageUrl = await announceBook(bookId).then(r => r.message_url, () => null)
      return { bookId, coverUrl, coverFailed, messageUrl }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] })
      queryClient.invalidateQueries({ queryKey: ['authors'] })
    },
  })
}

export function useAnnounceBook() {
  return useMutation({ mutationFn: (bookId: number) => announceBook(bookId) })
}

export function useRemoveMyBook() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (bookId: number) => removeMyBook(bookId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['books'] }),
  })
}

export function useAddRecommendation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (text: string) => addRecommendation(text),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recommendations'] }),
  })
}

export function useRemoveMyRecommendation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => removeMyRecommendation(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recommendations'] }),
  })
}
