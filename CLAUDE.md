# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A web dashboard for a book club — tracks the current read, voting history, and club statistics. Part of the Book Club project; data comes from a separate `bookclub-api` backend (also consumed by a Telegram bot), so **this repo has no backend code** — all data access goes through `VITE_API_URL`.

All club content (book titles, member names, UI labels) is in Russian. Match that when adding user-facing strings.

## Commands

```bash
npm run dev       # dev server (Vite)
npm run build     # tsc -b && vite build — type-checks before bundling
npm run lint      # ESLint over the whole project (clean — keep it so: .tsx files export only components)
npm run preview   # preview a production build
npm test          # vitest (watch mode)
npm run test:ui   # vitest with the browser UI
```

Run all tests once (no watch): `npx vitest run`. Single file: `npx vitest run src/utils/polls.test.ts`. Tests sit next to each utils module (`src/utils/<module>.test.ts`), sharing fixtures from `src/utils/testFixtures.ts`.

**Production** is this VPS (see the root `../CLAUDE.md`): the `frontend` service of the `docker compose` stack builds the bundle in a Node stage and serves `dist/` from an nginx container (`nginx.conf`, SPA fallback to `index.html`); host nginx in front of it serves `https://bookclub.narangi.design`, which also proxies `/api` and `/covers` to the api. Deploy: `cd .. && docker compose build frontend && docker compose up -d frontend`.

Link previews: crawlers don't run JS, so OG meta lives in `index.html` (site-wide card, `public/og-image.png`) and `nginx.conf` swaps in the award's title, description and `public/og-award-2026.png` for `/survey*` and `/awards` via `sub_filter` — the `sub_filter` strings must match `index.html` exactly, so change both together (and the award image/dates for each new year).

`VITE_API_URL`, `VITE_TELEGRAM_BOT_USERNAME`, `VITE_TELEGRAM_BOT_ID` are baked in at build time — in prod they come from the root `../.env` as Docker build args (`FRONTEND_API_URL`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_BOT_ID`), so changing them needs a rebuild. `.env.local` is only for local `npm run dev` (`VITE_API_URL` falls back to `http://localhost:8000`). Unset bot username hides Telegram login (password form only); username set but id unset skips the redirect and shows only the widget popup. Telegram login only works on a domain registered with `@BotFather` via `/setdomain` (`bookclub.narangi.design`) — not on localhost without a tunnel.

## Architecture

### Data flow: api → hooks → components

Every resource (`books`, `club-status`, `polls`, `poll-votes`, `award-votes`, `award-events`, `members`, `authors`) follows a strict three-layer pipeline, each layer in a single `index.ts`/`index.tsx` (not one file per resource):

- **`src/api/index.ts`** — raw `fetch` wrappers, one function per endpoint (`fetchBooks`, `fetchPolls`, ...). Helpers underpin them: `get` (public), `authGet`/`authPut` (attach `Authorization: Bearer <token>` from `localStorage['bookclub_token']`) — all throw on a non-OK response, so an error body never lands in the (persisted) query cache as data. `members`, `recommendations` and the survey endpoints use `authGet`; everything else is public.
- **`src/hooks/index.ts`** — one TanStack Query hook per fetch function (`useBooks`, `usePolls`, ...), each with a fixed `queryKey`. `useMemberVisibility()` (hidden vs visible — hidden names are drawn as `Hatch`) derives from `useAuth().hasToken`.
- **Components/pages** consume only the hooks — never call `api/` or `fetch` directly.

Query caching is global in [App.tsx](src/App.tsx): a single `QueryClient` (`staleTime` 5 min, `gcTime` 24 h) is wrapped in `PersistQueryClientProvider` with a `localStorage` sync persister, so query results survive page reloads.

### Auth

[AuthContext](src/context/AuthContext.tsx) (the provider; the context object and `useAuth` are in [useAuth.ts](src/context/useAuth.ts)) owns the JWT (`localStorage['bookclub_token']`) and current user. Login, logout and a rejected token drop the cached private queries (`PRIVATE_QUERY_KEYS`: members, recommendations, survey answer, tiebreak vote) so the next person on the browser never sees them; public ones stay cached — add a new auth-only query there. On mount it validates any stored token against `/api/auth/me` and clears it on failure. `PrivateRoute` in [App.tsx](src/App.tsx) gates `/members`, `/members/:id`, `/stats`, `/survey` and `/recommendations` behind `isAuthed`, redirecting to `/login` with the origin path in router state. `hasToken` (token present, not yet validated) is distinct from `isAuthed` (validated) — `useMemberVisibility` intentionally uses the weaker `hasToken` check to decide whether to blur member names.

[LoginPage](src/pages/LoginPage.tsx) offers two ways in, both ending in the same `login()` call: Telegram (primary) and the original username/password form (fallback, posts to `/api/auth/login`) — the backend keeps both live in parallel for now. `AuthUser.auth_method` (`'password' | 'telegram'`) tracks which one issued the session; [AccountModal](src/components/layout/AccountModal.tsx) uses it to hide the password-change form for Telegram sessions, since there's no password to change.

Telegram login has two paths into the same `/api/auth/telegram-login` flow, both in `LoginPage.tsx`, switched between automatically — the user only ever sees one button, never told there are two mechanisms:
- **Primary — plain redirect**: the visible button's `onClick` (`handleTelegramRedirectClick`) sets a `sessionStorage` flag, then `href={telegramAuthUrl()}` navigates straight to `oauth.telegram.org/auth` with `return_to` pointing back at `/login`; no popup, no `postMessage`. On return, an effect checks both `location.search` and `location.hash` for the signed fields (both instant-auto-confirm and manual/logged-out requests turned out to use the same query format — kept the fragment check anyway as cheap insurance) and immediately strips them via `history.replaceState`.
- **Fallback — Login Widget iframe** (`telegram-widget.js`, `data-onauth` → `window.onTelegramAuth`): `useFallback` state flips to `true` when the redirect-return effect finds the `sessionStorage` flag set (we did navigate away) but no signed fields came back — at that point the widget silently replaces the redirect link in the same spot, no "try this instead" copy shown. Has its own known gap on some users' VPNs, where the popup+`postMessage` handshake can silently fail (flash and close, no callback, no error) — mitigated by a `window.blur`/`focus` heuristic (popup opens → closes → callback still hasn't fired shortly after → show a "check your connection" hint), not fully solved. Don't remove this fallback without confirming the redirect path holds up for everyone first — it's exactly the failure mode the redirect path was added to avoid.

### Telegram Mini App (`/app`)

[MiniAppPage](src/pages/MiniAppPage.tsx) is the Telegram Mini App (`t.me/EliteBookClubBot/app`, registered in BotFather with URL `https://bookclub.narangi.design/app`): a route outside `Layout`, no site header. It loads Telegram's `telegram-web-app.js` itself (only on `/app`) — our copy in `public/` (refresh it now and then from telegram.org), with a 10 s cap, so a proxy that can't reach telegram.org doesn't leave a blank screen; the fonts are self-hosted too (`public/fonts/`, Brygada 1918 and Nunito Sans from Google Fonts, cyrillic + latin), logs in on its own with the signed `initData` (`loginWithWebAppInitData` → `POST /api/auth/telegram-webapp`, same JWT and `login()` as the site; 403 = not in the club chat, its own screen) and greets by first name, else @nick (`greetingName` in `utils/miniapp.ts`). Opened outside Telegram it says so; the launch's outcome is kept for the page's life, so coming back to `/app` doesn't log in again. Home is [MiniAppHome](src/components/miniapp/MiniAppHome.tsx): the dashboard's `CurrentBook` формуляр, the meeting row (`useNextMeeting` — only while a confirmed `/meeting` is ahead; Moscow time, worded like the bot, `formatMeetingTime`), the award plate (only while the survey is open) and action tiles. Site pages open inside the app with their own header; [TelegramBackButton](src/components/miniapp/TelegramBackButton.tsx) (mounted in App, a no-op on the plain site) shows Telegram's back button everywhere but `/app`. External links go through `openExternal` (t.me stays in Telegram). «Добавить книгу» is [AddBook](src/components/miniapp/AddBook.tsx) (`/app/add`, each step its own `?step=` history entry so Telegram's back steps back): form (duplicate check as you type — `useDuplicateBook`, the api's own fuzzy match; author suggestions from `/api/authors`) → cover (`useCoverSearch` by title and author: the bot's Google Books → LitRes search; pick, view full screen, or upload a picture) → the chat post to check → «Добавить и написать в чат» (`useSubmitBook`: add, save the cover, have the bot post it) → «Готово» (back leads home via `state.backTo`). **Nothing is saved before that last tap** — leaving on any step leaves no book and no post. «Мои книги» is [MyBooks](src/components/miniapp/MyBooks.tsx) (`/app/my`): the member's books from `useBooks` (by `user.member_id`), `FilterBar` tabs, ✕ on queued ones → a confirm → `useRemoveMyBook` (the bot tells the chat, like a public `/remove`). «Порекомендовать» is [Recommend](src/components/miniapp/Recommend.tsx) (`/app/recommend`): one free field with a live preview of the stone's chat post and the site card; «Отправить в чат» → `useAddRecommendation` (the bot posts, then the api saves that post; `saved_by_member_id` null → the card says «через приложение»); below it the member's own app-made ones (author = them, `saved_by_member_id` null — ones others saved from the chat with /recommend aren't theirs to remove), each with ✕ → `useRemoveMyRecommendation` (the bot deletes its post, or past 48 h rewrites it). Shared pieces: `BottomBar` (main + quiet sub button), `StoneScreen` (the hovering stone), `ConfirmDialog` + `RemoveButton` (the removal confirm and the row ✕, «Мои книги» and recommendations alike). On a wide window (Telegram Desktop opens the Main App from the bot's profile large) it stays a phone-wide column in the middle (`$column` in `MiniAppPage.scss`), and `CurrentBook` takes its phone layout inside `.miniapp` whatever the window (its `narrow` mixin). Its main button is the site's look (`.miniapp-main-button`: filled wine, 6px cut), never Telegram's native MainButton. Mockups: the «Мини-приложение» boards on the design canvas.

### Computation lives in utils, not components

[src/utils/](src/utils/) holds all data-shaping/aggregation functions consumed by chart and stat components, one module per topic: `polls.ts` (votes, stages, runner-ups, lucky/unlucky/buried books), `books.ts` (per-month breakdowns, time to election, a book's history), `members.ts`, `rivalries.ts`, `awards.ts` (Книга года / Антикнига года podiums), `nominations.ts` (the year's playful nominations and poll facts on the results pages), `telegram.ts` (recommendation entity trees), `format.ts` (dates, member names, `plural` for Russian number agreement — use it instead of hardcoding «книг»/«голосов» next to a number), `common.ts` (`groupBy`, `year`). [index.ts](src/utils/index.ts) only re-exports them, so everything imports from `@/utils`. Chart components in `src/components/charts/` are thin: they take already-shaped data and render Recharts primitives. When adding a new chart, add its data function to the matching module (with a unit test in its `.test.ts`) rather than computing inline in the component.

### Charts

All charts go through Recharts, centralized in [src/components/charts/index.tsx](src/components/charts/index.tsx): shared color palette (`diagramColors`, in [theme.ts](src/components/charts/theme.ts) next to it), tooltip style (`TT_STYLE`), and axis/grid presets (`TICK`, `GRID_V/H`, `AXIS`, ...) live at the top of that file — reuse them instead of restyling per-chart so all charts stay visually consistent. Only the charts actually on a page live there (`HBarChart`, `SimpleLineChart`, `GroupedBarChart`) — unused ones were removed, add a new one when a page needs it.

### Books chosen without a poll win

`Book.elected_method`: `poll`, `decision` («Выбор вне очереди», the bot's `/choose`) or `tiebreak` («Выбор после ничьей» — picked by the club out of a tie; `elected_poll_id` points at the tied poll, which has no winner). `chosenWithoutPoll` / `CHOSEN_LABEL` in `utils/books.ts` are the one place for it: a `chosen` event in the book's history, the short form after «Выбрана» (формуляр stamp, book page), out-of-turn rows between the polls on `/polls` (`ChoiceRow`) and the tie's pick on its poll row. Poll stats must keep a `tiebreak` book out of «won the poll» (see `luckyBooks`).

### Poll structure (two-stage runoffs)

A `Poll` has `stage` (1 or 2) and `parent_poll_id` (null for stage 1, pointing at the stage-1 poll for a stage-2 runoff). The frontend joins these client-side — there's no backend join: a two-round poll is displayed as one session on `/polls`, and the winner is read from the runoff's `winner_book_id` if present, else the stage-1 poll's. `pollSessions` in `utils/polls.ts` pairs each first round with its runoff, and `sessionVoters` counts a session's voters as the larger of its two rounds (voters can't be matched across rounds) — use them rather than re-joining; see also `topRunnerUps`.

### Routing & path alias

React Router v7, routes declared in [App.tsx](src/App.tsx). Pages other than the dashboard, login and 404 are `React.lazy` chunks (`<Suspense>` inside `Layout`, so the header stays while one loads) — add a new page the same way. Unknown paths hit the `*` route ([NotFoundPage](src/pages/NotFoundPage.tsx)); a book/author/member id that doesn't exist renders the same [NotFound](src/components/layout/NotFound.tsx) (Клубный камень, the club mascot from `src/assets/mascot/`, speaking in the first person) — only once that list has loaded, so a real one never flashes «not found». `/survey` and everything under it sit behind [SurveyGate](src/components/survey/SurveyGate.tsx): until the bot's `/survey_start` opens the year's survey (`SurveyMeta.opened_at`), Клубный камень says it's coming instead. `@/` is aliased to `src/` in both `vite.config.ts` and `tsconfig.app.json` — use it for all internal imports.

### Styles

CSS Modules (`.scss` via `sass`, scoped per component) — no global utility classes. Each component owns its own stylesheet next to it.

Headings follow one scale on every page, defined once in [index.scss](src/index.scss) (`--heading-1/2/3` and their `-sm` phone sizes): `.page-title` (h1, 32px), `.section-title` (h2, 24px — any section, including ones inside cards like «Антикнига года»), `.subsection-title` (h3, 20px — only under an h2 that groups several sections, e.g. «Твои ответы»). Sections are 48px apart (32px on phones); a block that ends a section without being a `.section` (a stats row, a charts grid) uses the same margin. Don't give a heading its own font-size — pick the level; the award pages (`.award-decor`) only add the festive hero title.

### Shared look (the 2026 redesign)

One job, one look: before drawing a control, reuse the one that already does that job. The pieces live in [src/components/ui/](src/components/ui/), the cut-corner mixins in [src/styles/_cut.scss](src/styles/_cut.scss) (`cut($n)` clips, `frame($n, $line, $bg)` also draws the 1px hairline — a border would be clipped off at the corners).

- **`Chip`** — the only status plate: tones `read` (wine) / `queue` (neutral dark) / `removed` (linen) / `gold` (book of the year, always with the spark); `md` on pages and tables, `sm` on tiles and phones.
- **Status words** — one book: «прочитана / в очереди / выбыла»; tabs, section and column headings: «Прочитаны / В очереди / Выбыли»; the first tab is «Все».
- **Dates** — never «г.». Tables: `formatTableDate` (09.10.2026); everywhere else `formatDate` (9 окт. 2026).
- **Filters** — the global `.filter-row` / `.filter-btn` tab row ([FilterBar](src/components/layout/FilterBar.tsx)); award years use it too.
- **Tables** — [DataTable.scss](src/components/ui/DataTable.scss): 44px header, 64px rows, no › arrow, the whole row is an overlay link (`.dtable-link`; inner links/buttons get `.dtable-raise` or z-index 2). Columns via `--cols`. Sortable headers are `SortTh` with `useSort` (order in the URL, `?sort=key.dir`; click: natural direction → flipped → default) and a `SortNote` line above the table that names the order and offers «Сбросить сортировку».
- **`BookTile`** — the one cover tile, 150px desktop / 104px phone (CSS), lines: title, author, muted date line, «от …», optional gold chip.
- **`RecButton`** — recording link, one triangle and the words «Запись в чате»: `badge` on cover tiles (opens on hover), `square` in table rows, `full` on the book page / profile / «Сейчас читаем».
- **Green (`--color-text-subtle`) means a person** — names and @nicks. Statuses, dates, chart hints are muted. Exception: the stat subtitles on the dashboard.
- **`Hatch`** replaces blur for guests; it draws in `currentColor`, so wrap it in the colour of the text it hides.
- **`VoteBarList`** — the same bars as the award (`AwardBars`): cut corners, winner in wine with the spark.
- **`Shelf`** — a person's books as spines (`shelfOf` in `utils/people.ts`); a lone book leans on a bookend.
