import './StatNumberCard.scss'
import { Link } from 'react-router-dom'
import Hatch from '@/components/ui/Hatch'

interface StatNumberCardProps {
  value: number | string
  label: string
  /** line under the label — green on the dashboard, muted elsewhere */
  sub?: string
  subMuted?: boolean
  /** hidden for guests: the number is inked over in wine */
  blur?: boolean
  href?: string
}

export default function StatNumberCard({ value, label, sub, subMuted, blur, href }: StatNumberCardProps) {
  const content = (
    <>
      <div className="stat-value">{blur ? <Hatch width={52} height={30} seed={7} /> : value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className={`stat-sub${subMuted ? ' stat-sub--muted' : ''}`}>{sub}</div>}
    </>
  )
  return href
    ? <Link to={href} className="stat-card stat-card--link">{content}</Link>
    : <div className="stat-card">{content}</div>
}
