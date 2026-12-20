export type MemberVisibility = 'visible' | 'blur'

export interface Member {
  id: number
  telegram_username?: string | null
  telegram_fullname: string
}

export interface Author {
  id: number
  name: string
}

export interface Book {
  id: number
  title: string
  author_id: number | null
  country: string | null
  added_by_member_id: number | null
  added_at: string | null        // ISO date string
  status: 'to_read' | 'read' | 'removed'
  elected_poll_id: number | null  // the poll it won — or, for 'tiebreak', the tied poll (which has no winner)
  elected_at: string | null      // ISO date string
  /** poll: won a poll; decision: «выбор вне очереди» (bot /choose); tiebreak: «выбор после ничьей» — picked by the club out of a tie */
  elected_method?: ElectedMethod | null
  annotation?: string | null
  discussion_url?: string | null
  cover_url?: string | null
}

export type ElectedMethod = 'poll' | 'decision' | 'tiebreak'

export interface Poll {
  id: number
  parent_poll_id: number | null  // null for stage 1; references stage-1 poll id for runoffs
  stage: 1 | 2
  date: string                   // ISO date string
  winner_book_id: number | null
  total_voters: number | null
}

/** GET /api/club-status — the current book is the most recently elected one */
export interface ClubStatus {
  current_book: {
    id: number
    title: string
    author_id: number | null
    author_name: string | null
    elected_at: string
    elected_poll_id: number | null
    elected_method: ElectedMethod | null
  } | null
  /** choosing: a poll after the current book is still open; unknown: a later poll ended without a winner, or nothing elected yet */
  state: 'reading' | 'choosing' | 'unknown'
}

export interface PollVote {
  id: number
  poll_id: number
  book_id: number
  votes_count: number
}

export interface AwardEvent {
  year: number
  total_voters: number | null
  /** Mean "сколько книг прочитали" answer; null where that year's answers weren't stored */
  avg_books_read: number | null
}

export interface AwardVote {
  id: number
  year: number
  book_id: number
  liked_votes: number
  disliked_votes: number | null      // null for 2023 (no disliked question that year)
  round2_votes: number | null        // null if the "Книга года" race had only one round
  is_winner: boolean
}

/** The next club meeting, as the bot's confirmed /meeting saved it — null once it has passed or before any */
export interface NextMeeting {
  starts_at: string               // ISO datetime
  zoom_url: string | null
  announcement_url: string | null // the bot's announcement in the club chat
}

export interface SurveyMeta {
  year: number
  deadline: string           // ISO datetime string
  candidate_count: number
  opened_at: string | null   // null until the bot's /survey_start opens the survey
  is_closed: boolean
}

export interface SurveyResponse {
  favorite_book_ids: number[]
  least_favorite_book_ids: number[]
  books_read_count: number | null
  open_text: string | null
  /** When the member last saved it (ISO); null if they haven't answered yet. Only in GET responses. */
  updated_at?: string | null
}

/** The year's "Книга года" second round (the anti-award never has one) */
export interface Tiebreak {
  deadline: string            // ISO datetime string
  candidate_book_ids: number[]
  resolved: boolean
}

export interface BookHistoryPollEvent {
  type: 'poll'
  session_id: number       // stage-1 poll id; stage 1 + its stage-2 runoff are one timeline point
  date: string              // ISO date string, stage1.date
  is_win: boolean
  stage1: Poll
  stage2: Poll | null
  votes: PollVote[]         // full results for every candidate in the session, both stages
}

export interface BookHistoryAwardEvent {
  type: 'award'
  year: number
  liked_votes: number
  disliked_votes: number | null
  round2_votes: number | null
  total_voters: number | null
}

export interface BookHistoryAddedEvent {
  type: 'added'
  date: string | null       // ISO date string
  added_by_member_id: number | null
}

/** A book chosen without a poll win: out of turn, or by the club out of a tie */
export interface BookHistoryChosenEvent {
  type: 'chosen'
  date: string              // ISO date string, elected_at
  method: 'decision' | 'tiebreak'
}

export interface BookHistoryRemovedEvent {
  type: 'removed'
}

// Reverse-chronological order (finish → start), as returned by the API.
export type BookHistoryEvent =
  | BookHistoryRemovedEvent
  | BookHistoryAwardEvent
  | BookHistoryPollEvent
  | BookHistoryChosenEvent
  | BookHistoryAddedEvent

/** Telegram MessageEntity as stored by the bot — offsets are UTF-16 code units, same as JS strings */
export interface TelegramEntity {
  type: string
  offset: number
  length: number
  url?: string
}

export interface Recommendation {
  id: number
  message_url: string
  author_member_id: number
  saved_by_member_id: number | null   // null: written in the Mini App («через приложение»)
  text: string
  entities: TelegramEntity[]
  message_date: string
  created_at: string
}

/** An active book /add would refuse a title for — the Mini App shows it as the member types */
export interface DuplicateBook {
  id: number
  title: string
  author_name: string | null
  cover_url: string | null
  status: Book['status']
  added_by: string | null
}

/** A cover candidate from Google Books / LitRes; (source, ref_id) is what the api saves it by */
export interface CoverCandidate {
  source: string
  ref_id: string
  url: string
}

/** POST /api/app/books: added, or refused as a duplicate */
export type AddBookResult = { ok: true; book_id: number } | { exists: true; existing_title: string }
