'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Application } from '../../types'
import type { ToastFn, UpdateApplicationFn } from '../../context/AppDataContext'
import { useMinuteClock } from '../../hooks/useMinuteClock'
import { calendarDateKey } from '../../utils/date'
import { LoadError } from '../../components/ui/LoadError'
import { CalendarToolbar } from './CalendarToolbar'
import {
  anchorBeside, CalendarDeadline, CalendarEvent, calendarStateFromParams, CalendarView, monthGridDays, monthTitle,
  weekDaysOf, weekTitle,
} from './calendarUtils'
import { DayEventsPopover } from './DayEventsPopover'
import { MonthView } from './MonthView'
import { focusIfConnected, useEventOverlays } from './useEventOverlays'
import { WeekView } from './WeekView'
import { AgendaView } from './AgendaView'
import { useShortcut } from '../../components/shortcuts/useShortcut'

/** Below this width the calendar opens on the agenda. */
const PHONE_QUERY = '(max-width: 640px)'

type DayListState = { day: Date; events: CalendarEvent[]; deadlines: CalendarDeadline[]; anchor: DOMRect; opener: HTMLElement }

export function CalendarPage({ applications, ready, navigate, updateApplication, toast }: {
  applications: Application[]
  ready: boolean
  navigate: (path: string) => void
  updateApplication: UpdateApplicationFn
  toast: ToastFn
}) {
  const searchParams = useSearchParams()
  const [cursor, setCursor] = useState(() => calendarStateFromParams(searchParams).cursor)
  const [view, setView] = useState<CalendarView>(() => calendarStateFromParams(searchParams).view)
  const [dayList, setDayList] = useState<DayListState | null>(null)
  const now = useMinuteClock()
  const {
    byDay, deadlinesByDay, openCreate, openCreateOnDay, openEvent, openDeadline, setPopover, toggleTask, moveEvent, overlays, personalStatus, reloadPersonal,
  } = useEventOverlays({ applications, now, navigate, updateApplication, toast })

  const todayKey = calendarDateKey(now)
  const weekDays = weekDaysOf(cursor)
  const visibleDays = view === 'month' ? monthGridDays(cursor) : weekDays
  const showingToday = view === 'month'
    ? cursor.getFullYear() === now.getFullYear() && cursor.getMonth() === now.getMonth()
    : todayKey >= calendarDateKey(visibleDays[0]) && todayKey <= calendarDateKey(visibleDays[visibleDays.length - 1])
  const title = view === 'month' ? monthTitle(cursor) : weekTitle(weekDays[0], weekDays[6])

  const setCalendarUrl = (nextView: CalendarView, nextCursor: Date) => {
    if (nextView === view && calendarDateKey(nextCursor) === calendarDateKey(cursor)) return
    const params = new URLSearchParams()
    params.set('view', nextView)
    params.set('date', calendarDateKey(nextCursor))
    window.history.pushState({}, '', `/calendar?${params}`)
    setView(nextView)
    setCursor(nextCursor)
  }
  const step = (direction: 1 | -1) => {
    const next = new Date(cursor)
    if (view === 'month') {
      // Keep the day of month, clamped to the target month's length (31 Jan + 1 month is 28/29 Feb, not 3 Mar).
      next.setDate(1)
      next.setMonth(next.getMonth() + direction)
      next.setDate(Math.min(cursor.getDate(), new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()))
    } else next.setDate(next.getDate() + direction * 7)
    setCalendarUrl(view, next)
  }

  // Phones open on 'Lịch trình' unless the link names a view: a month or week grid is not readable at 390px.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('view') || !window.matchMedia(PHONE_QUERY).matches) return
    queueMicrotask(() => setView('agenda'))
  }, [])
  useShortcut('create', () => { openCreate(new Date()) })

  useEffect(() => {
    const restoreCalendarState = () => {
      const state = calendarStateFromParams(new URLSearchParams(window.location.search))
      setView(state.view)
      setCursor(state.cursor)
    }
    window.addEventListener('popstate', restoreCalendarState)
    return () => window.removeEventListener('popstate', restoreCalendarState)
  }, [])

  const openDayList = useCallback((day: Date, events: CalendarEvent[], deadlines: CalendarDeadline[], opener: HTMLElement) => {
    setDayList({ day, events, deadlines, anchor: opener.getBoundingClientRect(), opener })
  }, [])
  const monthHandlers = { onCreate: openCreateOnDay, onOpenEvent: openEvent, onOpenDeadline: openDeadline, onToggle: toggleTask, onMore: openDayList }

  return <div className="page calendar-page">
    <section className="calendar-shell" aria-label="Lịch công việc" aria-busy={personalStatus === 'loading'}>
      <CalendarToolbar
        view={view}
        title={title}
        showingToday={showingToday}
        onToday={() => setCalendarUrl(view, new Date())}
        onStep={step}
        onView={nextView => setCalendarUrl(nextView, cursor)}
        onAdd={() => openCreate(new Date())}
      />
      {personalStatus === 'loading' && <div className="calendar-loading-bar" role="status"><span className="sr-only">Đang tải lịch…</span></div>}
      {(personalStatus === 'error' || personalStatus === 'retrying') && <LoadError
        className="calendar-load-error"
        message="Không tải được việc cá nhân."
        retrying={personalStatus === 'retrying'}
        onRetry={reloadPersonal}
      />}
      {view === 'month'
        ? <MonthView cursor={cursor} byDay={byDay} deadlinesByDay={deadlinesByDay} todayKey={todayKey} handlers={monthHandlers} onMove={moveEvent} />
        : view === 'agenda' ? <AgendaView
          days={weekDays}
          byDay={byDay}
          deadlinesByDay={deadlinesByDay}
          todayKey={todayKey}
          onOpenEvent={openEvent}
          onOpenDeadline={openDeadline}
          onToggle={toggleTask}
          onCreateDay={openCreateOnDay}
        /> : <WeekView
          days={weekDays}
          byDay={byDay}
          deadlinesByDay={deadlinesByDay}
          now={now}
          ready={ready}
          onOpenEvent={openEvent}
          onOpenDeadline={openDeadline}
          onCreateDay={openCreateOnDay}
          onCreateRange={openCreate}
          onSlot={start => openCreate(start)}
          onMove={moveEvent}
        />}
    </section>
    {dayList && <DayEventsPopover
      day={dayList.day}
      events={dayList.events}
      deadlines={dayList.deadlines}
      overdue={calendarDateKey(dayList.day) < todayKey}
      anchor={dayList.anchor}
      onClose={returnFocus => {
        if (returnFocus) focusIfConnected(dayList.opener)
        setDayList(null)
      }}
      onPick={(event, item) => {
        setDayList(null)
        setPopover({ type: 'event', event, anchor: anchorBeside(item), opener: dayList.opener })
      }}
      onPickDeadline={(deadline, item) => {
        setDayList(null)
        setPopover({ type: 'deadline', deadline, anchor: anchorBeside(item), opener: dayList.opener })
      }}
    />}
    {overlays}
  </div>
}
