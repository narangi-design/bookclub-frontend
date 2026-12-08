import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchMembers, fetchBooks, fetchClubStatus, fetchPolls, fetchPollVotes, fetchAwardVotes, fetchAwardEvents, fetchAuthors,
  fetchSurveyMeta, fetchSurveyCandidates, fetchSurveyResponse, submitSurveyResponse,
  fetchSurveyOpenTexts, fetchTiebreak, fetchTiebreakVote, submitTiebreakVote, fetchRecommendations, fetchNextMeeting,
} from '@/api'
import { useAuth } from '@/context/useAuth'
import type { MemberVisibility, SurveyResponse } from '@/types'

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
