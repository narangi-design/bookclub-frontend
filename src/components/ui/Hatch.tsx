// Hidden-for-guests placeholder: a slanted pen scribble, as if the name were
// inked over. Drawn in currentColor, so it takes the colour of the text it
// stands in for (a name's green, a muted column, a wine number…).

function rng(seed: number) {
  let s = seed * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

const cache = new Map<string, string[]>()

function scribble(w: number, h: number, seed: number): string[] {
  const key = `${w}:${h}:${seed}`
  const hit = cache.get(key)
  if (hit) return hit
  const r = rng(seed)
  const u = (a: number, b: number) => a + (b - a) * r()
  const step = 1.7
  const slant = h * 0.45
  const out = [0, 1].map(pass => {
    const pts: string[] = []
    let x = slant + 1 + pass * step * 0.5
    let top = true
    while (x < w - 1) {
      pts.push(top
        ? `${(x + u(-0.5, 0.5)).toFixed(1)},${(1 + u(0, h * 0.15)).toFixed(1)}`
        : `${(x - slant + u(-0.5, 0.5)).toFixed(1)},${(h - 1 - u(0, h * 0.15)).toFixed(1)}`)
      x += step * u(0.7, 1.3)
      top = !top
    }
    return pts.join(' ')
  })
  cache.set(key, out)
  return out
}

interface Props {
  width?: number
  height?: number
  seed?: number
  className?: string
}

export default function Hatch({ width = 64, height = 11, seed = 1, className }: Props) {
  const [a, b] = scribble(width, height, seed)
  return (
    <svg
      width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', overflow: 'visible', flex: 'none' }}
      role="img" aria-label="скрыто — войдите, чтобы увидеть"
    >
      <polyline points={a} fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />
      <polyline points={b} fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" opacity={0.6} />
    </svg>
  )
}
