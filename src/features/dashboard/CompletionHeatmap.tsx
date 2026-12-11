'use client'

import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { CalendarCheck2, LayoutGrid, Table2 } from 'lucide-react'
import { EmptyMini } from '../../components/ui/EmptyMini'
import { completionLevel, type CompletionDay, type CompletionYear } from './dashboardData'
import { buttonClass } from '../../components/ui/Button'

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
/** Rows that carry a weekday label, as GitHub labels every other day. */
const LABELLED_ROWS = new Set([1, 3, 5])

const pad2 = (value: number) => String(value).padStart(2, '0')
const fullDate = (date: Date) => `${WEEKDAYS[date.getDay()]}, ${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`
const dayText = (day: CompletionDay) => `${fullDate(day.date)}: ${day.count ? `${day.count} việc hoàn thành` : 'không có việc hoàn thành'}`

/** Columns that start a new month (by their Sunday), with the month's short label; a label too close to the next is dropped. */
function monthLabels(weeks: CompletionDay[][]) {
  const starts = weeks.flatMap((week, index) => index === 0 || week[0].date.getMonth() !== weeks[index - 1][0].date.getMonth()
    ? [{ index, label: `T${week[0].date.getMonth() + 1}` }]
    : [])
  return starts.filter((start, position) => position === starts.length - 1 || starts[position + 1].index - start.index >= 3)
}

/** Completed tasks per month over the shown range, for the table view. */
function monthTotals(weeks: CompletionDay[][]) {
  const months = new Map<string, { label: string; count: number }>()
  weeks.flat().forEach(day => {
    if (day.future) return
    const key = `${day.date.getFullYear()}-${pad2(day.date.getMonth() + 1)}`
    const month = months.get(key) ?? { label: `Tháng ${day.date.getMonth() + 1}/${day.date.getFullYear()}`, count: 0 }
    month.count += day.count
    months.set(key, month)
  })
  return [...months.values()].reverse()
}

/**
 * 'Hoạt động hoàn thành': a GitHub-style year grid, one cell per day (columns are weeks, Sunday on top), shaded by the
 * number of tasks completed that day. The grid is one tab stop; arrow keys move between days and the line under the
 * grid reads out the day under the pointer or the keyboard. 'Xem bảng' lists the monthly totals instead.
 */
export function CompletionHeatmap({ year }: { year: CompletionYear }) {
  const { weeks, total, thresholds } = year
  const [showTable, setShowTable] = useState(false)
  const lastIndex = weeks.flat().reduce((last, day, index) => day.future ? last : index, 0)
  const [focusIndex, setFocusIndex] = useState(lastIndex)
  const [active, setActive] = useState<number | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  // Show the latest weeks first when the grid is wider than the panel (phones).
  useEffect(() => {
    const scroller = scrollRef.current
    if (scroller) scroller.scrollLeft = scroller.scrollWidth
  }, [showTable])

  const days = weeks.flat()
  const activeDay = active === null ? undefined : days[active]
  const labels = monthLabels(weeks)
  const legend = [0, 1, 2, 3, 4]

  const moveFocus = (index: number) => {
    if (index < 0 || index > lastIndex) return
    setFocusIndex(index)
    setActive(index)
    gridRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.focus()
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[event.key]
    if (step !== undefined) {
      event.preventDefault()
      moveFocus(focusIndex + step)
    } else if (event.key === 'Home') {
      event.preventDefault()
      moveFocus(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      moveFocus(lastIndex)
    }
  }

  return <section className="panel completion-heatmap" aria-labelledby="completion-heatmap-title">
    <div className="panel-head">
      <div>
        <h2 id="completion-heatmap-title">Hoạt động hoàn thành</h2>
        <p>{total} việc hoàn thành trong 12 tháng qua · theo ngày tích xong</p>
      </div>
      {total > 0 && <button type="button" className={buttonClass('subtle', 'sm')} title={showTable ? 'Xem lưới' : 'Xem bảng'} aria-pressed={showTable} onClick={() => setShowTable(value => !value)}>
        {showTable ? <><LayoutGrid size={16} aria-hidden="true" /> Xem lưới</> : <><Table2 size={16} aria-hidden="true" /> Xem bảng</>}
      </button>}
    </div>
    {total === 0
      ? <EmptyMini icon={<CalendarCheck2 />} text="Chưa có việc nào được hoàn thành trong 12 tháng qua." />
      : showTable
        ? <div className="task-weeks-table-wrap"><table className="task-weeks-table">
          <caption className="sr-only">Số việc hoàn thành mỗi tháng</caption>
          <thead><tr><th scope="col">Tháng</th><th scope="col">Việc hoàn thành</th></tr></thead>
          <tbody>
            {monthTotals(weeks).map(month => <tr key={month.label}><th scope="row">{month.label}</th><td>{month.count}</td></tr>)}
          </tbody>
        </table></div>
        : <>
          <div className="heatmap-scroll" ref={scrollRef}>
            <div
              className="heatmap"
              style={{ '--hm-weeks': weeks.length } as CSSProperties}
              ref={gridRef}
              role="group"
              aria-label="Số việc hoàn thành mỗi ngày, dùng phím mũi tên để chuyển ngày"
              onKeyDown={onKeyDown}
              onPointerLeave={() => setActive(gridRef.current?.contains(document.activeElement) ? focusIndex : null)}
            >
              {labels.map(month => <span key={`m${month.index}`} className="heatmap-month" aria-hidden="true" style={{ gridColumn: month.index + 2 }}>{month.label}</span>)}
              {WEEKDAYS.map((name, row) => LABELLED_ROWS.has(row) && <span key={name} className="heatmap-weekday" aria-hidden="true" style={{ gridRow: row + 2 }}>{name}</span>)}
              {days.map((day, index) => {
                const place = { gridColumn: Math.floor(index / 7) + 2, gridRow: index % 7 + 2 }
                return day.future
                  ? <span key={index} className="heatmap-cell future" aria-hidden="true" style={place} />
                  : <span
                    key={index}
                    data-index={index}
                    className={`heatmap-cell level-${completionLevel(day.count, thresholds)} ${active === index ? 'active' : ''}`}
                    style={place}
                    tabIndex={index === focusIndex ? 0 : -1}
                    role="img"
                    aria-label={dayText(day)}
                    onPointerEnter={() => setActive(index)}
                    onFocus={() => { setFocusIndex(index); setActive(index) }}
                    onBlur={() => setActive(current => current === index ? null : current)}
                  />
              })}
            </div>
          </div>
          <div className="heatmap-foot">
            <p className="heatmap-readout" aria-hidden="true">
              {activeDay
                ? <><strong>{activeDay.count ? `${activeDay.count} việc hoàn thành` : 'Không có việc hoàn thành'}</strong> · {fullDate(activeDay.date)}</>
                : 'Rê chuột hoặc dùng phím mũi tên trên một ô để xem chi tiết'}
            </p>
            <div className="heatmap-legend" aria-label={`Mức màu: ít đến nhiều, ${thresholds[2] + 1}+ việc một ngày là mức đậm nhất`}>
              <span>Ít</span>
              {legend.map(level => <i key={level} className={`heatmap-cell level-${level}`} aria-hidden="true" />)}
              <span>Nhiều</span>
            </div>
          </div>
        </>}
  </section>
}
