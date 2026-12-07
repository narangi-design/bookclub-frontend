import './AwardDecor.scss'
import type { ReactNode } from 'react'
import goldStar from '@/assets/award/gold-medal-star.webp'
import divider from '@/assets/award/engraved-divider.webp'
import booksStar from '@/assets/award/books-star-engraved.webp'

// Award-page decoration ("gold foil on old paper") for the survey pages: the
// hero, an engraved divider and a closing vignette. Title and bar sparks are
// pure CSS under the page's .award-decor class — see AwardDecor.scss.

/** The award hero: a glowing gold star over the title, an engraved divider, an optional line of text */
export function AwardHero({ title, star = true, children }: { title: string; star?: boolean; children?: ReactNode }) {
  return (
    <header className="award-hero">
      {star && (
        <div className="award-hero-star" aria-hidden="true">
          <img src={goldStar} alt="" />
        </div>
      )}
      <span className="award-hero-eyebrow">Ежегодная премия</span>
      <h1 className="award-hero-title">{title}</h1>
      {children && <div className="award-hero-text">{children}</div>}
    </header>
  )
}

export function EngravedDivider() {
  return (
    <div className="engraved-divider" role="separator">
      <img src={divider} alt="" aria-hidden="true" />
    </div>
  )
}

export function DecorFinale() {
  return (
    <div className="decor-finale" aria-hidden="true">
      <img src={booksStar} alt="" />
    </div>
  )
}
