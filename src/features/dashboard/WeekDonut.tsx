'use client'

import { useState } from 'react'
import { PieChart } from 'lucide-react'
import { EmptyMini } from '../../components/ui/EmptyMini'
import type { TaskWeek } from './dashboardData'

type SeriesKey = 'done' | 'open' | 'overdue'

/** Clockwise from the top, in the same status colours as the weekly columns. */
const SERIES: { key: SeriesKey; label: string }[] = [
  { key: 'done', label: 'Đã xong' },
  { key: 'open', label: 'Còn mở' },
  { key: 'overdue', label: 'Quá hạn' },
]

const SIZE = 148
const STROKE = 16
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
/** Surface gap between arcs, measured along the ring. */
const GAP = 2

const percent = (part: number, whole: number) => whole ? Math.round(part / whole * 100) : 0
const pad2 = (value: number) => String(value).padStart(2, '0')
const dayMonth = (date: Date) => `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`

/**
 * 'Tuần này': this week's tasks (by due day) as a ring split into done / open / overdue, with the share done in the
 * middle. The legend carries every figure; hovering an arc or a legend row highlights the pair.
 */
export function WeekDonut({ week }: { week: TaskWeek | undefined }) {
  const [active, setActive] = useState<SeriesKey | null>(null)
  const total = week ? week.done + week.open + week.overdue : 0
  const shown = week ? SERIES.filter(series => week[series.key] > 0) : []
  const gap = shown.length > 1 ? GAP : 0
  let offset = 0
  const arcs = week ? shown.map(series => {
    const length = week[series.key] / total * CIRCUMFERENCE
    const arc = { key: series.key, dash: Math.max(0.5, length - gap), offset }
    offset += length
    return arc
  }) : []
  const donePercent = week ? percent(week.done, total) : 0
  const summary = week ? `Tuần này ${percent(week.done, total)}% đã xong: ${SERIES.map(series => `${week[series.key]} ${series.label.toLowerCase()}`).join(', ')}` : ''

  return <section className="panel week-donut" aria-labelledby="week-donut-title">
    <div className="panel-head">
      <div>
        <h2 id="week-donut-title">Tuần này</h2>
        <p>{week ? `${dayMonth(week.start)} – ${dayMonth(week.end)} · tính theo ngày đến hạn` : 'Tính theo ngày đến hạn'}</p>
      </div>
    </div>
    {!week || total === 0
      ? <EmptyMini icon={<PieChart />} text="Tuần này chưa có việc nào có hạn." />
      : <div className="week-donut-body">
        <figure className="week-donut-figure" role="img" aria-label={summary}>
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE} aria-hidden="true">
            <circle className="week-donut-track" cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} strokeWidth={STROKE} />
            <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
              {arcs.map(arc => <circle
                key={arc.key}
                className={`week-donut-arc ${arc.key} ${active && active !== arc.key ? 'dimmed' : ''}`}
                cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} strokeWidth={STROKE}
                strokeDasharray={`${arc.dash} ${CIRCUMFERENCE - arc.dash}`}
                strokeDashoffset={-arc.offset}
                onPointerEnter={() => setActive(arc.key)}
                onPointerLeave={() => setActive(current => current === arc.key ? null : current)}
              />)}
            </g>
          </svg>
          <figcaption className="week-donut-center" aria-hidden="true">
            <strong>{donePercent}%</strong>
            <span>đã xong</span>
            <span>{week.done}/{total} việc</span>
          </figcaption>
        </figure>
        <ul className="week-donut-legend" aria-label="Chú thích">
          {SERIES.map(series => <li
            key={series.key}
            className={active === series.key ? 'active' : undefined}
            onPointerEnter={() => setActive(series.key)}
            onPointerLeave={() => setActive(current => current === series.key ? null : current)}
          >
            <span className={`task-weeks-swatch ${series.key}`} aria-hidden="true" />
            <span className="week-donut-legend-label">{series.label}</span>
            <strong>{week[series.key]}</strong>
            <span className="week-donut-legend-share">{percent(week[series.key], total)}%</span>
          </li>)}
        </ul>
      </div>}
  </section>
}
