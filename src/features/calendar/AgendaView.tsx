'use client'

import { Check, Flag, Plus, Video } from 'lucide-react'
import { calendarDateKey, formatWeekdayDate } from '../../utils/date'
import { eventColorClass } from '../../utils/eventColors'
import { anchorOf, CalendarDeadline, CalendarEvent, deadlineAriaLabel, eventAriaLabel, eventTimeRange, PopoverAnchor } from './calendarUtils'

const NO_EVENTS: CalendarEvent[] = []
const NO_DEADLINES: CalendarDeadline[] = []

/**
 * 'Lịch trình': the week as a list of days, made for phones where a month grid of 390px cannot be read. Each day lists
 * its deadlines (whole day) then its events in time order; tasks keep their tick. A day with nothing is one quiet line
 * with a way to add, and a day already gone with nothing is left out. Rows open the same popovers as the grid.
 */
export function AgendaView({ days, byDay, deadlinesByDay, todayKey, onOpenEvent, onOpenDeadline, onToggle, onCreateDay }: {
  days: Date[]
  byDay: Map<string, CalendarEvent[]>
  deadlinesByDay: Map<string, CalendarDeadline[]>
  todayKey: string
  onOpenEvent: (event: CalendarEvent, anchor: PopoverAnchor, opener: HTMLElement) => void
  onOpenDeadline: (deadline: CalendarDeadline, anchor: PopoverAnchor, opener: HTMLElement) => void
  onToggle: (event: CalendarEvent) => void
  onCreateDay: (day: Date) => void
}) {
  return <div className="agenda" aria-label="Lịch trình trong tuần">
    {days.map(day => {
      const dayKey = calendarDateKey(day)
      const events = [...(byDay.get(dayKey) ?? NO_EVENTS)].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      const deadlines = deadlinesByDay.get(dayKey) ?? NO_DEADLINES
      const today = dayKey === todayKey
      const past = dayKey < todayKey
      const empty = !events.length && !deadlines.length
      const title = `${today ? 'Hôm nay · ' : ''}${formatWeekdayDate(day)}`
      if (empty && past) return null
      return <section key={dayKey} className={`agenda-day ${today ? 'today' : ''} ${past ? 'past' : ''} ${empty ? 'empty' : ''}`} aria-label={title}>
        <header className="agenda-day-head">
          <h2><span className="agenda-day-num">{day.getDate()}</span><span>{title}</span>{empty && <span className="agenda-empty">Không có việc</span>}</h2>
          <button type="button" className="icon-button" aria-label={`Thêm việc vào ${formatWeekdayDate(day)}`} title="Thêm việc" onClick={() => onCreateDay(day)}>
            <Plus size={17} aria-hidden="true" />
          </button>
        </header>
        {!empty && <ul className="agenda-list">
            {deadlines.map(deadline => <li key={`deadline-${deadline.id}`} className="agenda-item deadline">
              <span className="agenda-lead" aria-hidden="true"><Flag size={15} strokeWidth={2.25} /></span>
              <button type="button" className="agenda-face" aria-label={deadlineAriaLabel(deadline, past)} onClick={click => onOpenDeadline(deadline, anchorOf(click), click.currentTarget)}>
                <span className="agenda-time">Cả ngày</span>
                <span className="agenda-copy">
                  <strong>Hạn nộp · {deadline.application.companyName}</strong>
                  <small>{deadline.application.jobTitle}</small>
                </span>
              </button>
            </li>)}
            {events.map(event => <li key={`${event.kind}-${event.id}`} className={`agenda-item ${event.kind} ${eventColorClass(event.color)} ${event.completedAt ? 'completed' : ''}`}>
              {event.kind === 'interview'
                ? <span className="agenda-lead" aria-hidden="true"><Video size={15} strokeWidth={2.25} /></span>
                : <button type="button" className="calendar-check agenda-lead" aria-pressed={!!event.completedAt} aria-label={`${event.completedAt ? 'Mở lại' : 'Đánh dấu hoàn thành'}: ${event.title}`} onClick={() => onToggle(event)}>
                  <span className="calendar-check-box" aria-hidden="true">{event.completedAt && <Check size={11} strokeWidth={3} />}</span>
                </button>}
              <button type="button" className="agenda-face" aria-label={eventAriaLabel(event)} onClick={click => onOpenEvent(event, anchorOf(click), click.currentTarget)}>
                <span className="agenda-time">{eventTimeRange(event)}</span>
                <span className="agenda-copy">
                  <strong>{event.title}</strong>
                  {event.application && <small>{event.application.companyName}</small>}
                </span>
              </button>
            </li>)}
        </ul>}
      </section>
    })}
  </div>
}
