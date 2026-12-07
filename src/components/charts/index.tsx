import {
  BarChart, Bar,
  LineChart, Line,
  XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { diagramColors } from './theme'

// ── Visual constants ─────────────────────────────────────────────────────────
// All chart styling lives here. To change the look of all charts — change here.

// The palette is in ./theme (a components-only file keeps fast refresh working).

const TT_STYLE = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  color: 'var(--color-text)',
  fontSize: 12,
}

const TICK    = { fontSize: 11, fontWeight: 600, fill: 'var(--color-text-muted)' }  // standard axis labels
const TICK_SM = { fontSize: 10, fontWeight: 600, fill: 'var(--color-text-muted)' }  // dense axes (dates, numbers)

const GRID_V  = { stroke: 'var(--color-border)', vertical: false }   // CartesianGrid, no vertical lines
const GRID_H  = { stroke: 'var(--color-border)', horizontal: false } // CartesianGrid, no horizontal lines

const AXIS    = { tickLine: false, axisLine: false, tick: TICK }    // standard axis
const AXIS_SM = { tickLine: false, axisLine: false, tick: TICK_SM } // axis with smaller labels

const LEGEND  = { iconSize: 10, wrapperStyle: { fontSize: 12 } }

// ── Horizontal Bar Chart ──────────────────────────────────────────────────────

interface HBarChartProps {
  data: Record<string, unknown>[]
  dataKey: string
  color?: string
  height?: number
  barSize?: number
  yWidth?: number
  valueLabel?: string
}

export function HBarChart({
  data, dataKey, color = diagramColors[0], height, barSize, yWidth = 200, valueLabel = '',
}: HBarChartProps) {
  const bs = barSize ?? 12
  const h  = height  ?? (data.length * 24 + 12)

  return (
    <ResponsiveContainer width="100%" height={h}>
      <BarChart data={data} layout="vertical" barSize={bs}>
        <CartesianGrid {...GRID_H} />
        <XAxis type="number" {...AXIS_SM} />
        <YAxis
          type="category"
          dataKey="name"
          {...AXIS}
          width={yWidth}
          interval={0}
          tick={({ x, y, payload }: { x: string | number; y: string | number; payload: { value: string } }) => {
            const sx = Number(x) - yWidth + 4
            const sy = Number(y)
            const label = String(payload.value)
            // truncate to fit yWidth (~7px per char at font-size 11)
            const maxChars = Math.floor(yWidth / 7)
            const truncated = label.length > maxChars ? label.slice(0, maxChars - 1) + '…' : label
            return (
              <text x={sx} y={sy} dy={4} textAnchor="start" fill={TICK.fill} fontSize={TICK.fontSize} fontWeight={TICK.fontWeight}>
                {truncated}
              </text>
            )
          }}
        />
        <Tooltip contentStyle={TT_STYLE} formatter={((v: number) => [v, valueLabel]) as never} />
        <Bar dataKey={dataKey} fill={color} name={valueLabel} />
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Simple Line Chart ─────────────────────────────────────────────────────────

interface SimpleLineChartProps {
  data: Record<string, unknown>[]
  xKey: string
  yKey: string
  color?: string
  height?: number
  xInterval?: number
  yWidth?: number
  name?: string
  tooltipLabelFormatter?: (label: unknown) => string
  tooltipFormatter?: (value: number) => [number, string]
}

export function SimpleLineChart({
  data, xKey, yKey, color = diagramColors[0], height = 180, xInterval, yWidth = 24, name = '',
  tooltipLabelFormatter, tooltipFormatter,
}: SimpleLineChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data}>
        <CartesianGrid {...GRID_V} />
        <XAxis dataKey={xKey} {...AXIS_SM} interval={xInterval} />
        <YAxis {...AXIS} width={yWidth} />
        <Tooltip
          contentStyle={TT_STYLE}
          labelFormatter={tooltipLabelFormatter as ((label: unknown) => string) | undefined}
          formatter={tooltipFormatter as never}
        />
        <Line type="monotone" dataKey={yKey} stroke={color} strokeWidth={2} dot={false} name={name} />
      </LineChart>
    </ResponsiveContainer>
  )
}

// ── Grouped Bar Chart ────────────────────────────────────────────────────────

interface BarSeries { key: string; name: string; color: string }

interface GroupedBarChartProps {
  data: Record<string, unknown>[]
  xKey: string
  bars: BarSeries[]
  height?: number
  barSize?: number
  xInterval?: number
  stacked?: boolean
}

export function GroupedBarChart({ data, xKey, bars, height = 200, barSize = 36, xInterval, stacked }: GroupedBarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} barGap={4} barSize={barSize}>
        <CartesianGrid {...GRID_V} />
        <XAxis dataKey={xKey} {...AXIS} interval={xInterval ?? 0} />
        <YAxis {...AXIS} width={24} />
        <Tooltip contentStyle={TT_STYLE} />
        <Legend {...LEGEND} />
        {bars.map(b => (
          <Bar key={b.key} dataKey={b.key} fill={b.color} name={b.name}
            stackId={stacked ? 'stack' : undefined}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}
