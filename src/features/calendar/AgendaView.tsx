'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { CalendarDays, Check, Flag, Plus, Video } from 'lucide-react'
import { EmptyMini } from '../../components/ui/EmptyMini'
import { calendarDateKey, formatWeekdayDate } from '../../utils/date'
import { eventColorClass } from '../../utils/eventColors'
import {
  anchorOf, calendarEventKey, CalendarDeadline, CalendarEvent, CalendarEventKind, deadlineAriaLabel, eventAriaLabel,
  eventTimeRange, KIND_LABEL, PopoverAnchor,
} from './calendarUtils'

type AgendaFilter = 'all' | CalendarEventKind | 'deadline'
type AgendaDay = { day: Date; dayKey: string; events: CalendarEvent[]; deadlines: CalendarDeadline[] }

const FILTERS: { value: AgendaFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'interview', label: KIND_LABEL.interview },
  { value: 'task', label: KIND_LABEL.task },
  { value: 'personal', label: KIND_LABEL.personal },
  { value: 'deadline', label: 'Hạn nộp' },
]

/** Every day of `cursor`'s month that has at least one event or deadline, in date order. */
function monthDays(cursor: Date, byDay: Map<string, CalendarEvent[]>, deadlinesByDay: Map<string, CalendarDeadline[]>): AgendaDay[] {
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const length = new Date(year, month + 1, 0).getDate()
  const days: AgendaDay[] = []
  for (let date = 1; date <= length; date++) {
    const day = new Date(year, month, date)
    const dayKey = calendarDateKey(day)
    const events = byDay.get(dayKey) ?? []
    const deadlines = deadlinesByDay.get(dayKey) ?? []
    if (events.length || deadlines.length) days.push({ day, dayKey, events, deadlines })
  }
  return days
}

/**
 * 'Danh sách': the month of `cursor` as a list grouped by day, with the same events and deadlines as the grids. Chips
 * filter by kind (with counts for the month) and can hide completed tasks. A row opens the same popovers as a chip, so
 * editing, moving, recolouring and deleting work as in 'Tháng' and 'Tuần'. Opened on the current month, the list
 * scrolls to today (or the next day with items).
 */
export function AgendaView({ cursor, byDay, deadlinesByDay, todayKey, onOpenEvent, onOpenDeadline, onToggle, onCreate }: {
  cursor: Date
  byDay: Map<string, CalendarEvent[]>
  deadlinesByDay: Map<string, CalendarDeadline[]>
  todayKey: string
  onOpenEvent: (event: CalendarEvent, anchor: PopoverAnchor, opener: HTMLElement) => void
  onOpenDeadline: (deadline: CalendarDeadline, anchor: PopoverAnchor, opener: HTMLElement) => void
  onToggle: (event: CalendarEvent) => void
  onCreate: (day: Date) => void
}) {
  const [filter, setFilter] = useState<AgendaFilter>('all')
  const [hideCompleted, setHideCompleted] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const days = useMemo(() => monthDays(cursor, byDay, deadlinesByDay), [cursor, byDay, deadlinesByDay])

  const counts = useMemo(() => {
    const result: Record<AgendaFilter, number> = { all: 0, interview: 0, task: 0, personal: 0, deadline: 0 }
    for (const { events, deadlines } of days) {
      for (const event of events) result[event.kind]++
      result.deadline += deadlines.length
    }
    result.all = result.interview + result.task + result.personal + result.deadline
    return result
  }, [days])

  const shown = days.map(item => ({
    ...item,
    events: item.events.filter(event => (filter === 'all' || filter === event.kind) && !(hideCompleted && event.completedAt)),
    deadlines: filter === 'all' || filter === 'deadline' ? item.deadlines : [],
  })).filter(item => item.events.length || item.deadlines.length)

  // Runs again once the items arrive (they load after the first render) but not on every later change.
  const monthKey = calendarDateKey(cursor).slice(0, 7)
  const hasDays = days.length > 0
  useEffect(() => {
    const scroller = scrollRef.current
    if (!scroller || !hasDays || todayKey.slice(0, 7) !== monthKey) return
    const groups = Array.from(scroller.querySelectorAll<HTMLElement>('[data-day-key]'))
    const target = groups.find(group => (group.dataset.dayKey ?? '') >= todayKey)
    scroller.scrollTop = target ? target.offsetTop : scroller.scrollHeight
  }, [monthKey, todayKey, hasDays])

  const open = (event: CalendarEvent) => (input: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => {
    if ('key' in input) {
      if (input.key !== 'Enter' && input.key !== ' ') return
      input.preventDefault()
    }
    onOpenEvent(event, anchorOf(input), input.currentTarget)
  }

  return <div className="agenda">
    <div className="agenda-filters" role="group" aria-label="Lọc theo loại">
      {FILTERS.map(({ value, label }) => <button
        key={value}
        type="button"
        className={`chip agenda-filter ${value}`}
        aria-pressed={filter === value}
        onClick={() => setFilter(value)}
      >
        {value !== 'all' && <span className="calendar-legend-dot" aria-hidden="true" />}
        {label} <span className="count-pill">{counts[value]}</span>
      </button>)}
      <span className="status-tabs-divider" aria-hidden="true" />
      <button type="button" className="chip" aria-pressed={hideCompleted} onClick={() => setHideCompleted(value => !value)}>
        Ẩn việc đã xong
      </button>
    </div>
    <div ref={scrollRef} className="agenda-scroll">
      {shown.length
        ? shown.map(({ day, dayKey, events, deadlines }) => {
          const today = dayKey === todayKey
          const past = dayKey < todayKey
          return <section key={dayKey} data-day-key={dayKey} className={`agenda-day ${today ? 'today' : ''} ${past ? 'past' : ''}`} aria-labelledby={`agenda-${dayKey}`}>
            <div className="agenda-day-head">
              <h2 id={`agenda-${dayKey}`}>{formatWeekdayDate(day)}{today && <span className="agenda-today">Hôm nay</span>}</h2>
              <button
                type="button"
                className="calendar-day-add agenda-day-add"
                aria-label={`Thêm việc ngày ${day.getDate()} tháng ${day.getMonth() + 1}`}
                title="Thêm việc"
                onClick={() => onCreate(day)}
              ><Plus size={15} aria-hidden="true" /></button>
            </div>
            <ul className="agenda-list">
              {deadlines.map(deadline => <li key={`deadline-${deadline.id}`} className={`agenda-row deadline ${past ? 'overdue' : ''}`}>
                <span className="agenda-lead" aria-hidden="true"><Flag size={14} strokeWidth={2.25} /></span>
                <button
                  type="button"
                  className="agenda-face"
                  aria-label={deadlineAriaLabel(deadline, past)}
                  onClick={click => onOpenDeadline(deadline, anchorOf(click), click.currentTarget)}
                >
                  <span className="agenda-time">Cả ngày</span>
                  <span className="agenda-copy">
                    <strong>Hạn nộp · {deadline.application.companyName}</strong>
                    <small>{deadline.application.jobTitle}</small>
                  </span>
                  <span className="agenda-kind">Hạn nộp</span>
                </button>
              </li>)}
              {events.map(event => <li key={calendarEventKey(event)} className={`agenda-row ${event.kind} ${eventColorClass(event.color)} ${event.completedAt ? 'completed' : ''}`}>
                {event.kind === 'interview'
                  ? <span className="agenda-lead" aria-hidden="true"><Video size={14} strokeWidth={2.25} /></span>
                  : <button
                    type="button"
                    className="calendar-check agenda-lead"
                    aria-pressed={!!event.completedAt}
                    aria-label={`Đánh dấu hoàn thành: ${event.title}`}
                    title={event.completedAt ? 'Mở lại' : 'Đánh dấu hoàn thành'}
                    onClick={() => onToggle(event)}
                  >
                    <span className="calendar-check-box" aria-hidden="true">{event.completedAt && <Check size={11} strokeWidth={3} />}</span>
                  </button>}
                <div className="agenda-face" role="button" tabIndex={0} aria-label={eventAriaLabel(event)} onClick={open(event)} onKeyDown={open(event)}>
                  <time className="agenda-time" dateTime={event.startsAt}>{eventTimeRange(event)}</time>
                  <span className="agenda-copy">
                    <strong>{event.title}</strong>
                    {(event.application || event.note) && <small>{event.application?.companyName ?? event.note}</small>}
                  </span>
                  <span className="agenda-kind">{KIND_LABEL[event.kind]}</span>
                </div>
              </li>)}
            </ul>
          </section>
        })
        : <EmptyMini icon={<CalendarDays />} text={days.length ? 'Không có mục nào khớp bộ lọc.' : 'Không có mục nào trong tháng này.'} />}
    </div>
  </div>
}
