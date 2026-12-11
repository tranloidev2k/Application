'use client'

import { Fragment, Ref, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { ArrowRight, CalendarClock, Check, ChevronDown, Flag, ListTodo, MoreHorizontal, Plus, Search, Send, Video, X } from 'lucide-react'
import { Application } from '../../types'
import type { ToastFn, UpdateApplicationFn } from '../../context/AppDataContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { LoadError } from '../../components/ui/LoadError'
import { useMinuteClock } from '../../hooks/useMinuteClock'
import { calendarDateKey, calendarDayDiff } from '../../utils/date'
import { anchorOf, CalendarEvent, deadlineAriaLabel, eventAriaLabel, WEEKDAY_SHORT } from '../calendar/calendarUtils'
import { useEventOverlays } from '../calendar/useEventOverlays'
import { useStatusChange } from '../applications/useStatusChange'
import { KindFilterMenu } from './KindFilterMenu'
import { listedDay, noteExcerpt, queryTaskItems, rowTime, SORT_OPTIONS, splitTitleTag, TAB_OPTIONS, TASK_KIND_LABEL, TaskListItem, TaskSort, TaskTab, todayIndex, toTaskItems } from './taskListQuery'
import { TasksListSkeleton } from './TasksSkeleton'
import { TodaySummary } from './TodaySummary'
import { useTaskListQuery } from './useTaskListQuery'
import { BulkBar } from './BulkBar'
import { useRowSelection } from './useRowSelection'
import { useShortcut } from '../../components/shortcuts/useShortcut'
import { NAV_FOCUS, NAV_ITEM, NAV_KEY } from '../../components/shortcuts/navigation'
import { buttonClass } from '../../components/ui/Button'

/** How long a task ticked off in 'Cần làm' stays in place (struck through) before it leaves, so the tick can be seen and undone. */
const LEAVE_DELAY_MS = 1600

/** The same time of day, `days` from today. */
const sameTimeOn = (start: Date, now: Date, days: number) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, start.getHours(), start.getMinutes())

/** 'Dời sang hôm nay': today at the task's own time, or the next whole hour when that time has already gone by today. */
function laterToday(start: Date, now: Date) {
  const sameTime = sameTimeOn(start, now, 0)
  if (sameTime.getTime() > now.getTime()) return sameTime
  const nextHour = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1)
  return nextHour.getDate() === now.getDate() ? nextHour : sameTimeOn(start, now, 1)
}

/** A meeting link worth a 'Tham gia' button: an online interview whose place is a web address. */
const meetingUrl = (event?: CalendarEvent) => {
  const value = event?.interview?.format === 'online' ? event.interview.locationOrMeetingUrl?.trim() : undefined
  return value && /^https?:\/\//i.test(value) ? value : undefined
}

/** The day a row is grouped under, as a key ('undated' with no due time). */
const dayKeyOf = (item: TaskListItem, tab: TaskTab) => {
  const day = listedDay(item, tab)
  return day ? calendarDateKey(day) : 'undated'
}

/** The big day block on the first row of each day: '12' over 'T7' ('Hôm nay' for today), plus the month when it differs. */
function DayBadge({ day, now, overdue }: { day: Date | null; now: Date; overdue: boolean }) {
  if (!day) return <span className="task-day-badge undated"><b aria-hidden="true">–</b><small>Chưa hạn</small></span>
  const diff = calendarDayDiff(day, now)
  const otherMonth = day.getMonth() !== now.getMonth() || day.getFullYear() !== now.getFullYear()
  return <span className={`task-day-badge ${diff === 0 ? 'today' : ''} ${overdue ? 'overdue' : ''}`}>
    <b>{day.getDate()}</b>
    <small>{diff === 0 ? 'Hôm nay' : WEEKDAY_SHORT[day.getDay()]}</small>
    {otherMonth && diff !== 0 && <small className="task-day-month">thg {day.getMonth() + 1}</small>}
  </span>
}

/**
 * 'Danh sách công việc': every calendar item (personal tasks, application tasks, interviews and deadlines) plus the
 * application tasks with no due time, as one flat, sortable list. Three tabs: 'Cần làm' (overdue pinned on top), 'Đã
 * xong' and 'Tất cả' (with a 'Hôm nay' line). Rows open the calendar's own popovers, and offer the common next step
 * inline: move to tomorrow, join the call, mark the application sent.
 */
export function TasksPage({ applications, ready, navigate, updateApplication, toast }: {
  applications: Application[]
  ready: boolean
  navigate: (path: string) => void
  updateApplication: UpdateApplicationFn
  toast: ToastFn
}) {
  const now = useMinuteClock()
  const { events, deadlinesByDay, openCreate, openEvent, openDeadline, toggleTask, setManyCompleted, moveEvent, moveEvents, deleteEvents, overlays, personalStatus, reloadPersonal } = useEventOverlays({ applications, now, navigate, updateApplication, toast })
  const { requestStatusChange, statusModal } = useStatusChange(updateApplication, toast)
  const list = useTaskListQuery()
  const [leaving, setLeaving] = useState<string[]>([])
  const todayRef = useRef<HTMLLIElement>(null)
  // Until the applications and the personal tasks are both in, the list would show a partial or empty state.
  const loading = !ready || personalStatus === 'loading'

  const all = useMemo(() => toTaskItems(events, deadlinesByDay, applications, now), [events, deadlinesByDay, applications, now])
  // A task just ticked off in 'Cần làm' is listed as still open (shown struck through) until it leaves.
  const listed = useMemo(() => list.tab !== 'todo' || !leaving.length ? all : all.map(item => item.completed && leaving.includes(item.key)
    ? { ...item, completed: false, leaving: true, overdue: item.kind !== 'interview' && !!item.start && item.start.getTime() < now.getTime() }
    : item), [all, leaving, list.tab, now])
  const { tabCounts, kindCounts, items, pinned } = queryTaskItems(listed, { query: list.query, tab: list.tab, kinds: list.kinds, sort: list.sort })
  const todayAt = list.tab === 'all' && list.sort === 'time-asc' ? todayIndex(items, now) : -1
  // Sorted by time, rows of the same day share one day block (shown on the first); sorted by name or kind, every row has its own.
  const grouped = list.sort === 'time-asc' || list.sort === 'time-desc'
  const todayKey = calendarDateKey(now)
  const todayEmpty = todayAt >= 0 && dayKeyOf(items[todayAt], list.tab) !== todayKey
  const openCount = all.filter(item => !item.completed && !item.past).length
  const overdueCount = all.filter(item => item.overdue).length
  const subtitle = !loading && all.length ? `${openCount} việc cần làm${overdueCount ? ` · ${overdueCount} quá hạn` : ''}` : undefined
  const movableOverdue = items.slice(0, pinned).filter(item => item.event && item.kind !== 'interview' && !item.leaving)

  // Opening 'Tất cả' by time (from the tabs, the sort or a link) scrolls to today rather than leaving the reader at the
  // oldest item; later refreshes of the list leave the scroll alone.
  const scrollToToday = useRef(true)
  useEffect(() => {
    if (!scrollToToday.current || loading) return
    scrollToToday.current = false
    todayRef.current?.scrollIntoView({ block: 'center' })
  })
  // Rows with a tick (application and personal tasks) can be selected for the bulk bar; interviews and deadlines cannot.
  const selectableKeys = useMemo(() => items.filter(item => item.checkEvent && !item.leaving).map(item => item.key), [items])
  const selection = useRowSelection(selectableKeys)
  const selectedItems = items.filter(item => selection.isSelected(item.key))
  const selectedEvents = selectedItems.flatMap(item => item.checkEvent ? [item.checkEvent] : [])
  const bulkDone = (action: () => void) => { action(); selection.clear() }
  /** Each task keeps its own time of day on the new day; one with no due time gets 09:00. */
  const moveSelection = (day: Date) => bulkDone(() => moveEvents(selectedItems.flatMap(item => {
    if (!item.checkEvent) return []
    const target = new Date(day)
    if (item.start) target.setHours(item.start.getHours(), item.start.getMinutes(), 0, 0)
    else target.setHours(9, 0, 0, 0)
    return [{ event: item.checkEvent, target }]
  })))

  useShortcut('create', () => { openCreate(new Date()) })
  useShortcut('toggle-select', ({ navKey }) => {
    if (!navKey || !selectableKeys.includes(navKey)) return false
    selection.toggle(navKey)
  })
  useShortcut('clear-selection', selection.selected.length ? () => { selection.clear() } : undefined)

  const selectTab = (tab: TaskTab) => { scrollToToday.current = true; selection.clear(); list.setTab(tab) }
  const selectSort = (sort: TaskSort) => { scrollToToday.current = true; list.setSort(sort) }

  const tick = (item: TaskListItem) => {
    if (!item.checkEvent) return
    if (list.tab === 'todo' && !item.completed) {
      setLeaving(current => [...current, item.key])
      window.setTimeout(() => setLeaving(current => current.filter(key => key !== item.key)), LEAVE_DELAY_MS)
    }
    toggleTask(item.checkEvent)
  }

  const open = (item: TaskListItem) => (input: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => {
    if ('key' in input) {
      if (input.key !== 'Enter' && input.key !== ' ') return
      input.preventDefault()
    }
    if (item.event) openEvent(item.event, anchorOf(input), input.currentTarget)
    else if (item.deadline) openDeadline(item.deadline, anchorOf(input), input.currentTarget)
    else if (item.application) navigate(`/applications/${item.application.id}`)
  }

  const moveOverdueToToday = () => moveEvents(movableOverdue.map(item => ({ event: item.event!, target: laterToday(item.start!, now) })))
  const addTask = () => openCreate(new Date())

  const loadFailed = personalStatus === 'error' || personalStatus === 'retrying'
  const emptyText = loadFailed && !list.filtersActive ? 'Chưa có việc nào để hiện vì việc cá nhân chưa tải được.'
    : list.filtersActive ? 'Không có mục nào khớp bộ lọc.'
      : list.tab === 'todo' ? 'Không còn việc nào cần làm.'
        : list.tab === 'done' ? 'Chưa có việc nào được đánh dấu xong.'
          : 'Chưa có công việc nào.'

  return <div className="page tasks-page">
    <PageHeader
      title="Danh sách công việc"
      subtitle={subtitle}
      action={<button type="button" className={buttonClass('primary', 'md', 'tasks-add')} onClick={addTask}><Plus size={18} aria-hidden="true" /> Thêm việc</button>}
    />
    <div className="tasks-toolbar">
      <div className="segmented tasks-tabs" role="tablist" aria-label="Xem công việc">
        {TAB_OPTIONS.map(option => <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={list.tab === option.value}
          aria-controls="task-list-panel"
          onClick={() => selectTab(option.value)}
        >
          {option.label} {!loading && <span className="count-pill">{tabCounts[option.value]}</span>}
        </button>)}
      </div>
      <label className="search-box">
        <Search size={18} aria-hidden="true" />
        <input aria-label="Tìm kiếm" placeholder="Tìm tên việc hoặc công ty..." value={list.query} onChange={event => list.setQuery(event.target.value)} />
      </label>
      <div className="tasks-toolbar-controls">
        <KindFilterMenu kinds={list.kinds} counts={kindCounts} onChange={list.setKinds} />
        <label className="select-control sort-control">
          <span className="select-prefix" aria-hidden="true">Sắp xếp:</span>
          <select aria-label="Sắp xếp" value={list.sort} onChange={event => selectSort(event.target.value as TaskSort)}>
            {SORT_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </label>
      </div>
    </div>
    {loadFailed && <LoadError
      className="tasks-load-error"
      message="Không tải được việc cá nhân."
      retrying={personalStatus === 'retrying'}
      onRetry={reloadPersonal}
    />}
    {loading ? <TasksListSkeleton /> : <>
      {list.tab !== 'done' && !list.filtersActive && <TodaySummary items={all} now={now} onOpen={open} />}
      {list.filtersActive && <div className="active-filter">
        <span>{items.length} kết quả phù hợp</span>
        <button type="button" onClick={list.clear}><X size={14} aria-hidden="true" /> Xóa bộ lọc</button>
      </div>}
      <section id="task-list-panel" className="table-panel task-list-panel" role="tabpanel" aria-label={TAB_OPTIONS.find(option => option.value === list.tab)?.label}>
        {items.length
          ? <ul className={`task-list ${selection.selected.length ? 'selecting' : ''}`}>
            {pinned > 0 && <li className="task-list-heading overdue">
              <span>Quá hạn <span className="count-pill">{pinned}</span></span>
              {movableOverdue.length > 0 && <button type="button" className={buttonClass('subtle', 'sm')} onClick={moveOverdueToToday}>
                <CalendarClock size={15} aria-hidden="true" /> Dời {movableOverdue.length > 1 ? 'tất cả ' : ''}sang hôm nay
              </button>}
            </li>}
            {items.map((item, index) => {
              const key = dayKeyOf(item, list.tab)
              const sectionStart = index === 0 || index === pinned
              const firstOfDay = !grouped || sectionStart || key !== dayKeyOf(items[index - 1], list.tab)
              return <Fragment key={item.key}>
                {pinned > 0 && index === pinned && <li className="task-list-heading">Sắp tới</li>}
                {index === todayAt && todayEmpty && <li className="task-day-empty" ref={todayRef}>
                  <DayBadge day={now} now={now} overdue={false} /><span>Không có việc nào hôm nay</span>
                </li>}
                <TaskListRow
                  item={item}
                  now={now}
                  tab={list.tab}
                  day={firstOfDay ? listedDay(item, list.tab) : undefined}
                  dayStart={grouped && firstOfDay && !sectionStart}
                  rowRef={index === todayAt && !todayEmpty ? todayRef : undefined}
                  onOpen={open(item)}
                  onToggle={() => tick(item)}
                  selected={selection.isSelected(item.key)}
                  onSelect={item.checkEvent && !item.leaving ? event => selection.toggle(item.key, event) : undefined}
                  onTomorrow={item.event && item.start ? () => moveEvent(item.event!, sameTimeOn(item.start!, now, 1)) : undefined}
                  onApplied={item.deadline ? () => requestStatusChange(item.deadline!.application, 'APPLIED') : undefined}
                />
              </Fragment>
            })}
          </ul>
          : <div className="tasks-empty">
            <ListTodo aria-hidden="true" />
            <p>{emptyText}</p>
            {(list.filtersActive
              ? <button type="button" className={buttonClass('secondary', 'sm')} onClick={list.clear}><X size={15} aria-hidden="true" /> Xóa bộ lọc</button>
              : list.tab !== 'done' && <button type="button" className={buttonClass('secondary', 'sm')} onClick={addTask}><Plus size={15} aria-hidden="true" /> Thêm việc</button>)}
          </div>}
      </section>
    </>}
    {selection.selected.length > 0 && <BulkBar
      count={selection.selected.length}
      allDone={selectedItems.every(item => item.completed)}
      now={now}
      onComplete={() => bulkDone(() => setManyCompleted(selectedEvents, true))}
      onReopen={() => bulkDone(() => setManyCompleted(selectedEvents, false))}
      onMove={moveSelection}
      onDelete={() => bulkDone(() => deleteEvents(selectedEvents))}
      onClear={selection.clear}
    />}
    <button type="button" className={buttonClass('primary', 'md', 'tasks-fab')} aria-label="Thêm việc" onClick={addTask}><Plus size={22} aria-hidden="true" /></button>
    {overlays}
    {statusModal}
  </div>
}

function TaskListRow({ item, now, tab, day, dayStart, rowRef, onOpen, onToggle, onTomorrow, onApplied, selected, onSelect }: {
  item: TaskListItem
  now: Date
  tab: TaskTab
  /** The day block to show (first row of a day); undefined on the day's other rows. */
  day?: Date | null
  /** First row of a new day after another day: a stronger line above. */
  dayStart: boolean
  rowRef?: Ref<HTMLLIElement>
  onOpen: (input: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void
  onToggle: () => void
  onTomorrow?: () => void
  onApplied?: () => void
  selected: boolean
  /** Toggles the row in the selection (Shift: a range); absent for rows that cannot be selected. */
  onSelect?: (event: MouseEvent<HTMLElement>) => void
}) {
  const { event, deadline } = item
  const time = rowTime(item, now, tab)
  const label = event ? eventAriaLabel(event) : deadline ? deadlineAriaLabel(deadline, item.overdue) : `${TASK_KIND_LABEL[item.kind]}, chưa có hạn, ${item.title}, ${item.company ?? ''}`
  const done = item.completed || item.leaving
  const joinUrl = meetingUrl(event)
  const canMove = !!onTomorrow && item.kind !== 'interview' && !done
  const { tag, text } = splitTitleTag(item.title)
  const note = noteExcerpt(event?.note ?? event?.task?.note)
  const kindLabel = item.kind === 'interview' || item.kind === 'deadline' ? TASK_KIND_LABEL[item.kind] : ''
  const sub = [kindLabel, item.company, note].filter(Boolean)
  // Phones drop the time column: the sub-line opens with the time, or with how late it is.
  const mobileTime = time.late ? time.secondary : time.primary !== 'Chưa có hạn' ? time.primary : ''
  return <li
    ref={rowRef}
    className={`task-list-row ${item.kind} ${done ? 'completed' : ''} ${item.leaving ? 'leaving' : ''} ${item.overdue ? 'overdue' : ''} ${item.start ? '' : 'undated'} ${dayStart ? 'day-start' : ''} ${selected ? 'selected' : ''}`}
    {...{ [NAV_ITEM]: '', [NAV_KEY]: item.key }}
  >
    <span className="task-select-slot">{onSelect && <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      className="task-select"
      aria-label={`Chọn: ${item.title}`}
      title="Chọn (X) · Shift+click để chọn một dải"
      onClick={onSelect}
    ><span className="task-select-box" aria-hidden="true">{selected && <Check size={11} strokeWidth={3} />}</span></button>}</span>
    <span className="task-day">{day !== undefined && <DayBadge day={day} now={now} overdue={item.overdue} />}</span>
    {item.checkEvent
      ? <button
        type="button"
        className="calendar-check task-list-lead"
        aria-pressed={done}
        aria-label={`${done ? 'Mở lại' : 'Đánh dấu hoàn thành'}: ${item.title}`}
        title={done ? 'Mở lại' : 'Đánh dấu hoàn thành'}
        onClick={onToggle}
      >
        <span className="calendar-check-box" aria-hidden="true">{done && <Check size={12} strokeWidth={3} />}</span>
      </button>
      : <span className="task-list-lead" title={TASK_KIND_LABEL[item.kind]} aria-hidden="true">{item.kind === 'interview' ? <Video size={15} strokeWidth={2.25} /> : <Flag size={15} strokeWidth={2.25} />}</span>}
    <div className="task-list-face" role="button" tabIndex={0} aria-label={label} onClick={onOpen} onKeyDown={onOpen} {...{ [NAV_FOCUS]: '' }}>
      <span className="task-row-main">
        <span className="task-row-title">
          {tag && <span className="task-row-tag">{tag}</span>}
          <strong>{text}</strong>
        </span>
        {(sub.length > 0 || mobileTime) && <small className="task-row-sub">
          {mobileTime && <span className={`task-row-sub-time ${time.late ? 'late' : ''}`}>{mobileTime}</span>}
          {sub.length > 0 && <span>{sub.join(' · ')}</span>}
        </small>}
      </span>
      <span className="task-row-time">
        <span>{time.primary}</span>
        {time.secondary && <span className={time.late ? 'late' : ''}>{time.secondary}</span>}
        {!item.start && !done && <span className="task-list-open-hint">Mở đơn <ArrowRight size={13} aria-hidden="true" /></span>}
      </span>
    </div>
    {(canMove || joinUrl || onApplied || item.event || item.deadline) && <div className="task-list-actions">
      {joinUrl && !item.past && <a className={buttonClass('secondary', 'sm')} href={joinUrl} target="_blank" rel="noopener noreferrer"><Video size={15} aria-hidden="true" /> Tham gia</a>}
      {canMove && <button type="button" className={buttonClass('secondary', 'sm')} onClick={onTomorrow}><CalendarClock size={15} aria-hidden="true" /> Dời sang mai</button>}
      {onApplied && <button type="button" className={buttonClass('secondary', 'sm')} onClick={onApplied}><Send size={15} aria-hidden="true" /> Đã nộp</button>}
      {(item.event || item.deadline) && <button type="button" className="icon-button" aria-label={`Thêm thao tác: ${item.title}`} title="Thêm thao tác" onClick={onOpen}><MoreHorizontal size={18} aria-hidden="true" /></button>}
    </div>}
  </li>
}
