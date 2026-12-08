import type { ReactNode } from 'react'

/** Клубный камень, hovering, speaks in the first person — as on the site's 404 */
export default function StoneScreen({ image, title, children, bottom }: {
  image: string
  title: string
  children: ReactNode
  /** the BottomBar under it, if any */
  bottom?: ReactNode
}) {
  return (
    <>
      <div className="miniapp-body miniapp-stone-screen">
        <div className="miniapp-stone-wrap">
          <img className="miniapp-stone" src={image} alt="Клубный камень" />
          <span className="miniapp-stone-shadow" aria-hidden="true" />
        </div>
        <h1 className="miniapp-say-title">{title}</h1>
        <p className="miniapp-say-text">{children}</p>
      </div>
      {bottom}
    </>
  )
}
