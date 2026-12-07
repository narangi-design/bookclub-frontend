// The four-pointed spark of the award pages: book of the year, vote winners.
export default function Spark({ size = 12, color = 'var(--amber-light)' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" style={{ flex: 'none', display: 'block' }} aria-hidden="true">
      <path fill={color} d="M10 0C10.6 6.4 13.6 9.4 20 10C13.6 10.6 10.6 13.6 10 20C9.4 13.6 6.4 10.6 0 10C6.4 9.4 9.4 6.4 10 0Z" />
    </svg>
  )
}
