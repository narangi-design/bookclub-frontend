import './OpenTextCloud.scss'
import { Fragment } from 'react'

const SPARK = 'M10 0C10.6 6.4 13.6 9.4 20 10C13.6 10.6 10.6 13.6 10 20C9.4 13.6 6.4 10.6 0 10C6.4 9.4 9.4 6.4 10 0Z'

interface Props {
  texts: string[]
}

/** "Ваши послания": no cards — centered italic quotes divided by sparks, like epigraphs in a book */
export default function OpenTextCloud({ texts }: Props) {
  if (texts.length === 0) {
    return <p className="open-text-empty">Пока никто ничего не написал.</p>
  }

  return (
    <div className="open-text-epigraphs">
      {texts.map((text, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <span className="open-text-sep" aria-hidden="true">
              <svg viewBox="0 0 20 20"><path d={SPARK} /></svg>
            </span>
          )}
          <blockquote className="open-text-epigraph">{text}</blockquote>
        </Fragment>
      ))}
    </div>
  )
}
