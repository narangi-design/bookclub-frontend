import './Greeting.scss'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import stone from '@/assets/mascot/stone.webp'
import Icon from '@/components/ui/Icon'

const KEY = 'bookclub_greeting_closed'

/** Клубный камень introduces the site, in the first person. Closes for good. */
export default function Greeting() {
  const [closed, setClosed] = useState(() => localStorage.getItem(KEY) === '1')
  if (closed) return null
  return (
    <div className="greeting">
      <img src={stone} alt="" className="greeting-stone" />
      <div className="greeting-text">
        <div className="greeting-title">Я — Клубный камень.</div>
        <p>
          Я помню всё, что клуб читал с 2022 года: какие книги выбирали, кто за что голосовал
          и какие из них стали книгой года. Загляните в <Link to="/books">«Книги»</Link> — с них удобнее всего начать.
        </p>
      </div>
      <button className="greeting-close" aria-label="Закрыть" onClick={() => { localStorage.setItem(KEY, '1'); setClosed(true) }}>
        <Icon name="close" size={18} />
      </button>
    </div>
  )
}
