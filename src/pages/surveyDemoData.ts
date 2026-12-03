// Fixed mock data for the /survey/demo-* pages — standalone, static
// snapshots of each survey state for design discussion. Deliberately not
// wired to any live hook/mutation (no useSubmitSurveyResponse etc.) so these
// pages are safe to open without auth and never write anything real.
import type { AwardVote, Book, SurveyResponse, Tiebreak } from '@/types'

function demoBook(id: number, title: string, author_id: number, electedAt: string): Book {
  return {
    id,
    title,
    author_id,
    country: null,
    added_by_member_id: null,
    added_at: electedAt,
    status: 'read',
    elected_poll_id: null,
    elected_at: electedAt,
    cover_url: null,
  }
}

export const DEMO_AUTHORS: Record<number, string> = {
  1: 'Евгения Гинзбург',
  2: 'Гиллиан Флинн',
  3: 'Курт Воннегут',
  4: 'Джонатан Сафран Фоер',
  5: 'Габриэль Гарсиа Маркес',
  6: 'Сергей Довлатов',
  7: 'Джером К. Джером',
  8: 'Марина и Сергей Дяченко',
}

export const DEMO_BOOKS: Book[] = [
  demoBook(1, 'Крутой маршрут', 1, '2026-01-15'),
  demoBook(2, 'Исчезнувшая', 2, '2026-02-20'),
  demoBook(3, 'Колыбель для кошки', 3, '2026-03-18'),
  demoBook(4, 'Жутко громко и запредельно близко', 4, '2026-04-22'),
  demoBook(5, 'Сто лет одиночества', 5, '2026-05-30'),
  demoBook(6, 'Чемодан', 6, '2026-06-14'),
  demoBook(7, 'Трое в лодке не считая собаки', 7, '2026-07-09'),
  demoBook(8, 'Vita Nostra', 8, '2026-08-25'),
]

// --- /survey/demo-tiebreak ---

export const DEMO_ROUND_ONE_RESPONSE: SurveyResponse = {
  favorite_book_ids: [3, 1],
  least_favorite_book_ids: [2],
  books_read_count: 6,
  open_text: 'Отличный год для клуба!',
}

export const DEMO_TIEBREAK: Tiebreak = {
  deadline: '2027-01-12T23:59:59+00:00',
  candidate_book_ids: [3, 1, 4],
  resolved: false,
}

// --- /survey/demo-results ---

export const DEMO_AWARD_VOTES: AwardVote[] = [
  { id: 1, year: 2026, book_id: 3, liked_votes: 7, disliked_votes: 1, round2_votes: 5, is_winner: true },
  { id: 2, year: 2026, book_id: 1, liked_votes: 7, disliked_votes: 0, round2_votes: 3, is_winner: false },
  { id: 3, year: 2026, book_id: 2, liked_votes: 4, disliked_votes: 6, round2_votes: null, is_winner: false },
  { id: 4, year: 2026, book_id: 7, liked_votes: 3, disliked_votes: 6, round2_votes: null, is_winner: false },
  { id: 5, year: 2026, book_id: 4, liked_votes: 3, disliked_votes: 2, round2_votes: null, is_winner: false },
  { id: 6, year: 2026, book_id: 5, liked_votes: 2, disliked_votes: 1, round2_votes: null, is_winner: false },
  { id: 7, year: 2026, book_id: 6, liked_votes: 1, disliked_votes: 3, round2_votes: null, is_winner: false },
  { id: 8, year: 2026, book_id: 8, liked_votes: 1, disliked_votes: 0, round2_votes: null, is_winner: false },
]

export const DEMO_TOTAL_VOTERS = 9
export const DEMO_AVG_BOOKS_READ = 9.4

export const DEMO_OPEN_TEXTS: string[] = [
  'Этот год был богат на мрачные детективы — спасибо клубу за компанию в тёмные вечера!',
  'Хочу больше нон-фикшна в следующем году, пожалуйста 🙏',
  'Голосовала за «Колыбель для кошки» с самого начала — рада, что она победила!',
  'Было непросто выбрать нелюбимую — почти все книги зашли.',
]
