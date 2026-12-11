'use client'

import type { KeyboardEvent, MouseEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { calendarDayDiff, formatWeekdayDate } from '../../utils/date'
import { rowTime, splitTitleTag, TaskListItem, todaySummary } from './taskListQuery'

const nextDayLabel = (start: Date, now: Date) => {
  const diff = calendarDayDiff(start, now)
  return diff === 0 ? 'Hôm nay' : diff === 1 ? 'Ngày mai' : formatWeekdayDate(start)
}

/**
 * The card above the list: today's date, how many of today's tasks are done (with a thin bar), and the next open item,
 * which opens its details. Hidden when there is nothing today and nothing ahead.
 */
export function TodaySummary({ items, now, onOpen }: {
  items: TaskListItem[]
  now: Date
  onOpen: (item: TaskListItem) => (input: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void
}) {
  const { total, done, todayCount, next } = todaySummary(items, now)
  if (!todayCount && !next) return null
  const percent = total ? Math.round(done / total * 100) : 0
  const status = !todayCount ? 'Hôm nay trống' : total ? (done === total ? `Xong hết ${total} việc hôm nay` : `${done}/${total} việc đã xong`) : `${todayCount} mục trong ngày`
  const nextTitle = next ? splitTitleTag(next.title) : null

  return <section className="today-summary" aria-label="Hôm nay">
    <div className="today-summary-progress">
      <p className="today-summary-date">Hôm nay · {formatWeekdayDate(now)}</p>
      <p className="today-summary-status">{status}</p>
      {total > 0 && <div className="today-summary-bar" role="progressbar" aria-label="Tiến độ hôm nay" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-valuetext={`${done} trên ${total} việc`}>
        <span style={{ width: `${percent}%` }} />
      </div>}
    </div>
    {next && nextTitle && <button type="button" className="today-summary-next" onClick={onOpen(next)}>
      <span className="today-summary-next-label">Tiếp theo · {nextDayLabel(next.start!, now)} {rowTime(next, now, 'todo').primary}</span>
      <span className="today-summary-next-title">
        {nextTitle.tag && <span className="task-row-tag">{nextTitle.tag}</span>}
        <span>{nextTitle.text}</span>
      </span>
      <ArrowRight size={17} aria-hidden="true" className="today-summary-next-arrow" />
    </button>}
  </section>
}
