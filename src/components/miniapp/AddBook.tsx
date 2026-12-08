import './AddBook.scss'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAnnounceBook, useAuthors, useCoverSearch, useDuplicateBook, useSubmitBook, type SubmittedBook } from '@/hooks'
import { BOOK_STATUS, openExternal, plural } from '@/utils'
import type { CoverCandidate, DuplicateBook } from '@/types'
import Chip from '@/components/ui/Chip'
import Cover from '@/components/ui/Cover'
import Icon from '@/components/ui/Icon'
import BottomBar from './BottomBar'
import StoneScreen from './StoneScreen'
import stoneSweat from '@/assets/mascot/stone-sweat.webp'

/** The picked cover: a found candidate, the member's own picture, or none */
type CoverChoice = CoverCandidate | File | null

/**
 * «Добавить книгу» in the Mini App: title and author → cover (the bot's
 * search: Google Books, then LitRes — or the member's own picture) → the
 * chat post to check → «Добавить и написать в чат». Nothing is saved before
 * that last tap: leaving on any step leaves no book and no post. Each step
 * is its own history entry (?step=…), so Telegram's back button steps back.
 */
export default function AddBook({ name }: { name: string | null }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const step = params.get('step') ?? 'form'
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [cover, setCover] = useState<CoverChoice>(null)
  const [sent, setSent] = useState<SubmittedBook | null>(null)

  // a step opened without what it needs (e.g. a reload mid-flow) starts over
  const lost = (step !== 'form' && (!title || !author)) || (step === 'sent' && !sent)
  useEffect(() => {
    if (lost) navigate('/app/add', { replace: true })
  }, [lost, navigate])
  if (lost) return null

  const go = (next: string) => navigate(`/app/add?step=${next}`)

  if (step === 'cover') {
    return <CoverStep title={title} author={author} onPick={c => { setCover(c); go('preview') }} />
  }
  if (step === 'preview') {
    return <Preview title={title} author={author} cover={cover} name={name} onSent={s => {
      setSent(s)
      // the flow is over: back leads home, not into the posted form again
      navigate('/app/add?step=sent', { replace: true, state: { backTo: '/app' } })
    }} />
  }
  if (step === 'sent' && sent) {
    return <Sent title={title} author={author} name={name} sent={sent} onPosted={messageUrl => setSent({ ...sent, messageUrl })} />
  }
  return <BookForm title={title} author={author} setTitle={setTitle} setAuthor={setAuthor} onNext={() => go('cover')} />
}

// ── 1. Title and author ──

function BookForm({ title, author, setTitle, setAuthor, onNext }: {
  title: string
  author: string
  setTitle: (t: string) => void
  setAuthor: (a: string) => void
  onNext: () => void
}) {
  const navigate = useNavigate()
  const [typedTitle, setTypedTitle] = useState(title)
  const [authorFocused, setAuthorFocused] = useState(false)
  const { data: authors = [] } = useAuthors()

  // ask the api once typing pauses
  useEffect(() => {
    const t = setTimeout(() => setTypedTitle(title), 400)
    return () => clearTimeout(t)
  }, [title])
  const { data: duplicate, isFetching: checking } = useDuplicateBook(typedTitle)
  const settled = title === typedTitle && !checking
  const dup = typedTitle.trim().length >= 2 && title === typedTitle ? duplicate ?? null : null

  const q = author.trim().toLowerCase()
  const suggestions = q.length >= 2 ? authors.filter(a => a.name.toLowerCase().includes(q)).slice(0, 5) : []
  const known = authors.some(a => a.name.toLowerCase() === q)
  const showList = authorFocused && q.length >= 2 && !known

  const ready = title.trim() !== '' && author.trim() !== '' && !dup && settled
  const next = () => {
    setTitle(title.trim())
    setAuthor(author.trim())
    onNext()
  }

  return (
    <>
      <div className="miniapp-body ab">
        <Heading title="Добавить книгу" sub="Встанет в очередь от твоего имени" />

        <label className="ab-field">
          <span className="ab-label">Название</span>
          <input className="ab-input" value={title} autoFocus={!title} enterKeyHint="next" onChange={e => setTitle(e.target.value)} />
        </label>

        {dup && <DuplicateNotice book={dup} onOpen={() => navigate(`/books/${dup.id}`)} />}

        <div className={`ab-field ab-author${dup ? ' ab-dim' : ''}`}>
          <label className="ab-label" htmlFor="ab-author">Автор</label>
          <input id="ab-author" className="ab-input" value={author} autoComplete="off" enterKeyHint="done"
            onChange={e => setAuthor(e.target.value)}
            onFocus={() => setAuthorFocused(true)}
            onBlur={() => setTimeout(() => setAuthorFocused(false), 150)} />
          {showList && (
            <div className="ab-suggest">
              {suggestions.map(a => (
                <button type="button" key={a.id} className="ab-suggest-row" onMouseDown={e => e.preventDefault()}
                  onClick={() => { setAuthor(a.name); setAuthorFocused(false) }}>
                  <span>{a.name}</span><span className="ab-muted">уже в клубе</span>
                </button>
              ))}
              <button type="button" className="ab-suggest-row ab-suggest-new" onMouseDown={e => e.preventDefault()}
                onClick={() => setAuthorFocused(false)}>
                Добавить «{author.trim()}» как нового автора
              </button>
            </div>
          )}
        </div>

        <p className="ab-muted ab-hint">Дальше — обложка, потом проверим пост для чата. До последнего шага ничего не сохраняется.</p>
      </div>
      <BottomBar main={{ label: 'Дальше', onClick: next, disabled: !ready }} />
    </>
  )
}

function DuplicateNotice({ book, onOpen }: { book: DuplicateBook; onOpen: () => void }) {
  const [label, tone] = BOOK_STATUS[book.status]
  return (
    <div className="ab-notice">
      <div className="ab-notice-title">Похоже, эта книга уже есть в списке</div>
      <div className="ab-book">
        <Cover url={book.cover_url} title={book.title} width={40} />
        <div className="ab-book-text">
          <div className="ab-book-title">{book.title}</div>
          {book.author_name && <div className="ab-muted">{book.author_name}</div>}
          <div className="ab-book-meta">
            <Chip tone={tone} size="sm">{label}</Chip>
            {book.added_by && <span className="ab-name">от {book.added_by}</span>}
          </div>
        </div>
      </div>
      <button type="button" className="ab-link" onClick={onOpen}>Открыть книгу</button>
    </div>
  )
}

// ── 2. Cover ──

function CoverStep({ title, author, onPick }: { title: string; author: string; onPick: (cover: CoverChoice) => void }) {
  const { data: covers, isPending: searching, isError } = useCoverSearch(title, author)
  const [picked, setPicked] = useState(0)
  const [viewing, setViewing] = useState<number | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) onPick(file)
  }
  const filePicker = <input ref={fileInput} type="file" accept="image/*" hidden onChange={onFile} />
  const pickFile = () => fileInput.current?.click()
  const skip = { label: 'Без обложки', onClick: () => onPick(null) }

  if (searching) {
    return (
      <>
        <div className="miniapp-body ab">
          <Heading title="Обложка" sub="Ищу в Google Books и на Литресе…" />
          <div className="ab-grid">{[0, 1, 2].map(i => <span key={i} className="ab-skeleton" />)}</div>
          <p className="ab-muted ab-center">Литрес иногда думает секунд десять</p>
        </div>
        <BottomBar main={{ label: 'Берём', onClick: () => {}, disabled: true }} sub={skip} />
      </>
    )
  }

  if (isError || !covers?.length) {
    return (
      <StoneScreen image={stoneSweat} title="Не нашёл обложку" bottom={
        <BottomBar sub={{ label: 'Давай без обложки', onClick: () => onPick(null) }}>
          {filePicker}
          <button type="button" className="miniapp-main-button" onClick={pickFile}>Сфотографировать или выбрать</button>
        </BottomBar>
      }>
        Ни в Google Books, ни на Литресе нет книги «{title}». Может, сами закинем? Сфотографируй обложку или выбери картинку.
      </StoneScreen>
    )
  }

  const where = covers[0].source === 'cover_l' ? 'на Литресе' : 'в Google Books'
  const found = covers.length === 1 ? `Нашлась одна — ${where}`
    : `${plural(covers.length, ['Нашлась', 'Нашлись', 'Нашлось'])} ${covers.length} ${plural(covers.length, ['обложка', 'обложки', 'обложек'])} — ${where}`
  return (
    <>
      <div className="miniapp-body ab">
        <Heading title="Обложка" sub={`${title} · ${author}`} />
        <p className="ab-found">{found}</p>
        <div className="ab-grid">
          {covers.map((c, i) => (
            <div key={`${c.source}:${c.ref_id}`} className={`ab-cover${i === picked ? ' ab-cover--picked' : ''}`}>
              <button type="button" className="ab-cover-pick" onClick={() => setPicked(i)} aria-pressed={i === picked}>
                <img src={c.url} alt={`Вариант ${i + 1}`} loading="lazy" />
              </button>
              {i === picked && <span className="ab-cover-check" aria-hidden="true"><Icon name="check" size={14} stroke={2.2} /></span>}
              <button type="button" className="ab-cover-zoom" onClick={() => setViewing(i)} aria-label={`Вариант ${i + 1} крупно`}>
                <Icon name="search" size={16} />
              </button>
            </div>
          ))}
        </div>
        {filePicker}
        <button type="button" className="ab-secondary" onClick={pickFile}>
          {covers.length === 1 ? 'Не та — загрузить свою' : 'Ни одна — загрузить свою'}
        </button>
      </div>
      <BottomBar main={{ label: 'Берём', onClick: () => onPick(covers[picked]) }} sub={skip} />
      {viewing !== null && (
        <CoverViewer covers={covers} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)}
          onTake={i => { setPicked(i); onPick(covers[i]) }} />
      )}
    </>
  )
}

/** One candidate over the whole screen, to read what the thumbnail can't show; arrows go through them */
function CoverViewer({ covers, index, onIndex, onClose, onTake }: {
  covers: CoverCandidate[]
  index: number
  onIndex: (i: number) => void
  onClose: () => void
  onTake: (i: number) => void
}) {
  const many = covers.length > 1
  const step = (d: number) => onIndex((index + d + covers.length) % covers.length)
  return (
    <div className="ab-viewer" role="dialog" aria-modal="true" aria-label="Обложка крупно" onClick={onClose}>
      <div className="ab-viewer-top" onClick={e => e.stopPropagation()}>
        <span>{many ? `${index + 1} из ${covers.length}` : ''}</span>
        <button type="button" className="ab-viewer-icon" onClick={onClose} aria-label="Закрыть"><Icon name="close" size={22} /></button>
      </div>
      <div className="ab-viewer-stage">
        {many && <button type="button" className="ab-viewer-icon ab-viewer-prev" onClick={e => { e.stopPropagation(); step(-1) }} aria-label="Предыдущая"><Icon name="back" size={22} /></button>}
        <img src={covers[index].url} alt={`Вариант ${index + 1}`} onClick={e => e.stopPropagation()} />
        {many && <button type="button" className="ab-viewer-icon ab-viewer-next" onClick={e => { e.stopPropagation(); step(1) }} aria-label="Следующая"><Icon name="back" size={22} className="icon-forward" /></button>}
      </div>
      <div className="ab-viewer-bottom" onClick={e => e.stopPropagation()}>
        <button type="button" className="miniapp-main-button" onClick={() => onTake(index)}>Берём эту</button>
      </div>
    </div>
  )
}

// ── 3. The post, checked before anything is saved ──

function useCoverSrc(cover: CoverChoice): string | null {
  const objectUrl = useMemo(() => (cover instanceof File ? URL.createObjectURL(cover) : null), [cover])
  useEffect(() => () => { if (objectUrl) URL.revokeObjectURL(objectUrl) }, [objectUrl])
  return objectUrl ?? (cover && !(cover instanceof File) ? cover.url : null)
}

function Preview({ title, author, cover, name, onSent }: {
  title: string
  author: string
  cover: CoverChoice
  name: string | null
  onSent: (sent: SubmittedBook) => void
}) {
  const navigate = useNavigate()
  const submit = useSubmitBook()
  const src = useCoverSrc(cover)
  const refused = submit.data && 'exists' in submit.data ? submit.data.exists : null

  const send = () => submit.mutate({ title, author, cover }, {
    onSuccess: r => { if (!('exists' in r)) onSent(r) },
  })

  return (
    <>
      <div className="miniapp-body ab">
        <Heading title="Проверь пост" sub="Так его увидят в чате клуба" />
        <Post title={title} author={author} name={name} coverSrc={src} />
        {refused && <p className="ab-error">Пока выбиралась обложка, «{refused}» кто-то уже добавил — эта книга есть в списке.</p>}
        {submit.isError && <p className="ab-error">{submit.error.message || 'Не получилось добавить книгу'}. Попробуй ещё раз.</p>}
      </div>
      <BottomBar
        main={{ label: submit.isPending ? 'Добавляю…' : 'Добавить и написать в чат', onClick: send, disabled: submit.isPending || !!refused }}
        sub={{ label: 'Изменить обложку', onClick: () => navigate(-1), disabled: submit.isPending }}
      />
    </>
  )
}

// ── 4. Done ──

function Sent({ title, author, name, sent, onPosted }: {
  title: string
  author: string
  name: string | null
  sent: SubmittedBook
  onPosted: (messageUrl: string) => void
}) {
  const navigate = useNavigate()
  const retry = useAnnounceBook()
  const sub = sent.messageUrl ? 'Книга в очереди, пост в чате клуба' : 'Книга в очереди, а вот в чат написать не получилось'

  return (
    <>
      <div className="miniapp-body ab">
        <Heading title="Готово" sub={sub} />
        <Post title={title} author={author} name={name} coverSrc={sent.coverUrl} bookId={sent.bookId} />
        {sent.coverFailed && <p className="ab-error">Обложку сохранить не получилось — её можно добавить в боте: /cover.</p>}
        {retry.isError && <p className="ab-error">Снова не вышло. Попробуй чуть позже.</p>}
      </div>
      <BottomBar
        main={sent.messageUrl
          ? { label: 'Открыть пост в чате', onClick: () => openExternal(sent.messageUrl!) }
          : { label: retry.isPending ? 'Пишу в чат…' : 'Написать в чат ещё раз', disabled: retry.isPending,
              onClick: () => retry.mutate(sent.bookId, { onSuccess: r => onPosted(r.message_url) }) }}
        sub={{ label: 'На главную', onClick: () => navigate('/app') }}
      />
    </>
  )
}

/** The bot's post as the club sees it: the cover, the /add wording, «Открыть книгу» */
function Post({ title, author, name, coverSrc, bookId }: {
  title: string
  author: string
  name: string | null
  coverSrc: string | null
  bookId?: number
}) {
  const navigate = useNavigate()
  return (
    <div className="ab-post">
      {coverSrc && <img className="ab-post-cover" src={coverSrc} alt={`Обложка: ${title}`} />}
      <div className="ab-post-body">
        <div className="ab-post-from">Книжный клуб</div>
        <p>Новая книга в списке от <span className="ab-name">{name ?? 'тебя'}</span>!</p>
        <p>Название: «{title}»<br />Автор: {author}</p>
        <p>Удачи на голосовании. 😈</p>
      </div>
      <button type="button" className="ab-post-button" disabled={bookId === undefined}
        onClick={() => bookId !== undefined && navigate(`/books/${bookId}`)}>Открыть книгу</button>
    </div>
  )
}

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h1 className="ab-title">{title}</h1>
      <p className="ab-muted ab-sub">{sub}</p>
    </div>
  )
}
