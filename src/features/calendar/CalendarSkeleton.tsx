import { WEEKDAY_HEADERS } from './calendarUtils'

/** Cells (week row × day) that get a placeholder chip, so the grid does not read as an empty month. */
const CHIPS = new Set(['0-1', '0-3', '1-0', '1-2', '1-4', '2-1', '2-5', '3-2', '3-3', '4-0', '4-4', '5-1'])

/** The calendar before the route has rendered (the Suspense fallback): the toolbar and a month grid of placeholders. */
export function CalendarSkeleton() {
  return <div className="page calendar-page">
    <section className="calendar-shell calendar-skeleton" aria-busy="true" aria-label="Lịch công việc">
      <span className="sr-only" role="status">Đang tải lịch…</span>
      <div className="calendar-toolbar" aria-hidden="true"><div className="calendar-toolbar-row">
        <div className="calendar-navigation"><span className="skeleton sk-today" /><span className="skeleton sk-title" /></div>
        <div className="calendar-toolbar-actions"><span className="skeleton sk-switch" /><span className="skeleton sk-add" /></div>
      </div></div>
      <div className="calendar-grid month" aria-hidden="true">
        <div className="calendar-weekdays">{WEEKDAY_HEADERS.map(day => <span key={day}>{day}</span>)}</div>
        {Array.from({ length: 6 }, (_, week) => <div key={week} className="calendar-week-row">
          {Array.from({ length: 7 }, (_, day) => <div key={day} className="calendar-day">
            <span className="skeleton sk-date" />
            {CHIPS.has(`${week}-${day}`) && <span className="skeleton sk-chip" />}
          </div>)}
        </div>)}
      </div>
    </section>
  </div>
}
