'use client'

import { useState } from 'react'
import { BarChart3, Table2 } from 'lucide-react'
import { EmptyMini } from '../../components/ui/EmptyMini'
import type { TaskWeek } from './dashboardData'
import { buttonClass } from '../../components/ui/Button'

type SeriesKey = 'done' | 'open' | 'overdue'

/** Stack order, bottom to top. States, so they wear the status colours (good / neutral blue / critical). */
const SERIES: { key: SeriesKey; label: string }[] = [
  { key: 'done', label: 'Đã xong' },
  { key: 'open', label: 'Còn mở' },
  { key: 'overdue', label: 'Quá hạn' },
]

const pad2 = (value: number) => String(value).padStart(2, '0')
const dayMonth = (date: Date) => `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`
const weekRange = (week: TaskWeek) => `${dayMonth(week.start)} – ${dayMonth(week.end)}`
const totalOf = (week: TaskWeek) => week.done + week.open + week.overdue

/** Clean y-axis ticks: 0 up to a round maximum, at most 5 steps of 1, 2, 5, 10, 20… */
function axisTicks(max: number) {
  const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500]
  const step = steps.find(value => Math.ceil(max / value) <= 4) ?? 1000
  const top = Math.max(step, Math.ceil(max / step) * step)
  return Array.from({ length: top / step + 1 }, (_, index) => index * step)
}

/**
 * 'Công việc theo tuần': a stacked column per week (6 past weeks, this week, next week) of tasks done, still open and
 * overdue, by due week. Each column shows its numbers in a tooltip on hover and keyboard focus; 'Xem bảng' swaps the
 * chart for the same numbers as a table.
 */
export function TaskWeeksChart({ weeks }: { weeks: TaskWeek[] }) {
  const [showTable, setShowTable] = useState(false)
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(0, ...weeks.map(totalOf))
  const ticks = axisTicks(max)
  const top = ticks[ticks.length - 1]
  const totals = SERIES.map(series => weeks.reduce((sum, week) => sum + week[series.key], 0))

  return <section className="panel task-weeks" aria-labelledby="task-weeks-title">
    <div className="panel-head">
      <div>
        <h2 id="task-weeks-title">Công việc theo tuần</h2>
        <p>Việc ứng tuyển có hạn và việc cá nhân, tính theo tuần đến hạn · 8 tuần</p>
      </div>
      {max > 0 && <button type="button" className={buttonClass('subtle', 'sm')} title={showTable ? 'Xem biểu đồ' : 'Xem bảng'} aria-pressed={showTable} onClick={() => setShowTable(value => !value)}>
        {showTable ? <><BarChart3 size={16} aria-hidden="true" /> Xem biểu đồ</> : <><Table2 size={16} aria-hidden="true" /> Xem bảng</>}
      </button>}
    </div>
    {max === 0
      ? <EmptyMini icon={<BarChart3 />} text="Chưa có việc nào có hạn trong 8 tuần này." />
      : <>
        <ul className="task-weeks-legend" aria-label="Chú thích">
          {SERIES.map((series, index) => <li key={series.key}>
            <span className={`task-weeks-swatch ${series.key}`} aria-hidden="true" />{series.label} <strong>{totals[index]}</strong>
          </li>)}
        </ul>
        {showTable
          ? <div className="task-weeks-table-wrap"><table className="task-weeks-table">
            <caption className="sr-only">Số công việc mỗi tuần</caption>
            <thead><tr><th scope="col">Tuần</th>{SERIES.map(series => <th key={series.key} scope="col">{series.label}</th>)}<th scope="col">Tổng</th></tr></thead>
            <tbody>
              {weeks.map(week => <tr key={week.start.getTime()} className={week.current ? 'current' : undefined}>
                <th scope="row">{weekRange(week)}{week.current ? ' (tuần này)' : ''}</th>
                {SERIES.map(series => <td key={series.key}>{week[series.key]}</td>)}
                <td>{totalOf(week)}</td>
              </tr>)}
            </tbody>
          </table></div>
          : <div className="task-weeks-chart">
            <div className="task-weeks-axis" aria-hidden="true">
              {[...ticks].reverse().map(tick => <span key={tick}>{tick}</span>)}
            </div>
            <div className="task-weeks-plot">
              <div className="task-weeks-grid" aria-hidden="true">
                {ticks.map(tick => <i key={tick} style={{ bottom: `${tick / top * 100}%` }} />)}
              </div>
              <ol className="task-weeks-columns">
                {weeks.map((week, index) => {
                  const total = totalOf(week)
                  const shown = SERIES.filter(series => week[series.key] > 0)
                  const label = `Tuần ${weekRange(week)}${week.current ? ', tuần này' : ''}: ${SERIES.map(series => `${week[series.key]} ${series.label.toLowerCase()}`).join(', ')}`
                  return <li
                    key={week.start.getTime()}
                    className={`task-weeks-column ${week.current ? 'current' : ''} ${active === index ? 'active' : ''}`}
                    tabIndex={0}
                    aria-label={label}
                    onPointerEnter={() => setActive(index)}
                    onPointerLeave={() => setActive(current => current === index ? null : current)}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(current => current === index ? null : current)}
                  >
                    <span className="task-weeks-bar" style={{ height: `${total / top * 100}%` }}>
                      {shown.map(series => <span key={series.key} className={`task-weeks-segment ${series.key}`} style={{ flexGrow: week[series.key] }} />)}
                    </span>
                    {active === index && <span className={`task-weeks-tooltip ${index >= weeks.length - 2 ? 'left' : ''}`} role="tooltip">
                      <span className="task-weeks-tooltip-title">{weekRange(week)}{week.current ? ' · Tuần này' : ''}</span>
                      {[...SERIES].reverse().map(series => <span key={series.key} className="task-weeks-tooltip-row">
                        <i className={`task-weeks-key ${series.key}`} aria-hidden="true" /><strong>{week[series.key]}</strong>{series.label}
                      </span>)}
                    </span>}
                  </li>
                })}
              </ol>
            </div>
            <ol className="task-weeks-labels" aria-hidden="true">
              {weeks.map(week => <li key={week.start.getTime()} className={week.current ? 'current' : undefined}>
                {week.current ? <><span className="task-weeks-label-long">Tuần này</span><span className="task-weeks-label-short">{dayMonth(week.start)}</span></> : dayMonth(week.start)}
              </li>)}
            </ol>
          </div>}
      </>}
  </section>
}
