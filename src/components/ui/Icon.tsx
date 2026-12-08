// One icon set for the whole site: 24-unit grid, 1.5 stroke, square caps and
// mitred joins — drawn like the engraved hairlines of the award pages.
const PATHS = {
  home: <path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" />,
  books: <path d="M4 4h4v16H4zM10 4h4v16h-4zM15.6 5.4l3.6-1 4 15.2-3.6 1z" />,
  authors: <path d="M20 4C12.5 4.5 7.5 9.5 5.5 18.5M20 4c-.8 6.2-4.6 10.2-11.4 11.3M4 20l2-2" />,
  members: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.6 2.7-6.3 6-6.3s6 2.7 6 6.3" /><path d="M15.2 5.3a3 3 0 1 1 0 5.6M17.5 13.9c2.1.6 3.5 2.9 3.5 6.1" /></>,
  stats: <path d="M4 20h16M7 17v-5M12 17V6M17 17v-8" />,
  polls: <><path d="M3.5 11h17v9h-17zM8 11V4h8v7" /><path d="M10 7.5l1.5 1.5L14.5 6" /></>,
  awards: <path d="M12 3c.5 5 3.6 8.2 8.5 9-4.9.8-8 4-8.5 9-.5-5-3.6-8.2-8.5-9 4.9-.8 8-4 8.5-9z" />,
  recs: <><path d="M4 5h16v11h-8.5L7 19.5V16H4z" /><path d="M8 9h8M8 12h5" /></>,
  settings: <><path d="M4 7h9M19 7h1M4 17h3M13 17h7" /><circle cx="16" cy="7" r="2.3" /><circle cx="10" cy="17" r="2.3" /></>,
  login: <path d="M14 4h5v16h-5M4 12h10.5M10.5 8l4 4-4 4" />,
  logout: <path d="M10 4H5v16h5M14.5 8l4 4-4 4M18.5 12H9" />,
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M19 12H5.5M11 6l-6 6 6 6" />,
  external: <path d="M13 4h7v7M20 4l-9 9M17 14v6H4V7h6" />,
  chevron: <path d="M6 9l6 6 6-6" />,
  play: <path d="M8 5.5l11 6.5-11 6.5z" />,
  check: <path d="M5 12l5 5 9-10" />,
  plus: <path d="M12 4v16M4 12h16" />,
  video: <path d="M3 6h12v12H3zM15 10l6-3v10l-6-3" />,
  search: <><circle cx="10.5" cy="10.5" r="6.2" /><path d="M15 15l5 5" /></>,
} as const

export type IconName = keyof typeof PATHS

interface Props {
  name: IconName
  size?: number
  stroke?: number
  className?: string
}

export default function Icon({ name, size = 20, stroke = 1.5, className }: Props) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="square" strokeLinejoin="miter"
      className={className} style={{ flex: 'none', display: 'block' }} aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  )
}
