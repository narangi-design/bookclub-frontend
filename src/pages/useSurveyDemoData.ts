import { useAuthors, useSurveyCandidates } from '@/hooks'
import type { AwardVote, Book, SurveyResponse, Tiebreak } from '@/types'
import {
  DEMO_AUTHORS, DEMO_AWARD_VOTES, DEMO_BOOKS, DEMO_ROUND_ONE_RESPONSE, DEMO_TIEBREAK,
} from './surveyDemoData'

/**
 * The demo pages' data: the current survey's real candidates (titles,
 * authors, covers) once they've loaded, with the mock picks/votes from
 * surveyDemoData mapped onto them by position — mock book N becomes the Nth
 * real candidate by elected_at. Votes stay fake; only read-only public
 * endpoints are used, so the demos still never write anything. Falls back
 * to the all-mock fixtures while loading or if there are too few candidates.
 */
export function useSurveyDemoData() {
  const { data: candidates = [] } = useSurveyCandidates()
  const { data: authors = [] } = useAuthors()

  const real = [...candidates].sort((a, b) => (a.elected_at ?? '').localeCompare(b.elected_at ?? ''))
  if (real.length < DEMO_BOOKS.length) {
    return {
      books: DEMO_BOOKS,
      authorById: DEMO_AUTHORS,
      response: DEMO_ROUND_ONE_RESPONSE,
      tiebreak: DEMO_TIEBREAK,
      awardVotes: DEMO_AWARD_VOTES,
    }
  }

  const toReal = (mockId: number) => real[mockId - 1].id
  const books: Book[] = real
  const response: SurveyResponse = {
    ...DEMO_ROUND_ONE_RESPONSE,
    favorite_book_ids: DEMO_ROUND_ONE_RESPONSE.favorite_book_ids.map(toReal),
    least_favorite_book_ids: DEMO_ROUND_ONE_RESPONSE.least_favorite_book_ids.map(toReal),
  }
  const tiebreak: Tiebreak = { ...DEMO_TIEBREAK, candidate_book_ids: DEMO_TIEBREAK.candidate_book_ids.map(toReal) }
  const awardVotes: AwardVote[] = DEMO_AWARD_VOTES.map(v => ({ ...v, book_id: toReal(v.book_id) }))

  return {
    books,
    authorById: Object.fromEntries(authors.map(a => [a.id, a.name])) as Record<number, string>,
    response,
    tiebreak,
    awardVotes,
  }
}
