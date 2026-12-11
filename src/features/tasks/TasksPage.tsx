'use client'

import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { ArrowRight, CalendarClock, Check, ChevronDown, Flag, ListTodo, MoreHorizontal, Plus, Search, Send, Video, X } from 'lucide-react'
import { Application } from '../../types'
import type { ToastFn, UpdateApplicationFn } from '../../context/AppDataContext'
import { PageHeader } from '../../components/layout/PageHeader'
import { useMinuteClock } from '../../hooks/useMinuteClock'
import { eventColorClass } from '../../utils/eventColors'
import { anchorOf, CalendarEvent, deadlineAriaLabel, eventAriaLabel } from '../calendar/calendarUtils'
import { useEventOverlays } from '../calendar/useEventOverlays'
import { useStatusChange } from '../applications/useStatusChange'
import { KindFilterMenu } from './KindFilterMenu'
import { queryTaskItems, SORT_OPTIONS, TAB_OPTIONS, TASK_KIND_LABEL, TaskListItem, TaskSort, TaskTab, todayIndex, toTaskItems, whenLabel } from './taskListQuery'
import { useTaskListQuery } from './useTaskListQuery'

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
  const { events, deadlinesByDay, openCreate, openEvent, openDeadline, toggleTask, moveEvent, moveEvents, overlays } = useEventOverlays({ applications, now, navigate, updateApplication, toast })
  const { requestStatusChange, statusModal } = useStatusChange(updateApplication, toast)
  const list = useTaskListQuery()
  const [leaving, setLeaving] = useState<string[]>([])
  const todayRef = useRef<HTMLLIElement>(null)

  const all = useMemo(() => toTaskItems(events, deadlinesByDay, applications, now), [events, deadlinesByDay, applications, now])
  // A task just ticked off in 'Cần làm' is listed as still open (shown struck through) until it leaves.
  const listed = useMemo(() => list.tab !== 'todo' || !leaving.length ? all : all.map(item => item.completed && leaving.includes(item.key)
    ? { ...item, completed: false, leaving: true, overdue: item.kind !== 'interview' && !!item.start && item.start.getTime() < now.getTime() }
    : item), [all, leaving, list.tab, now])
  const { tabCounts, kindCounts, items, pinned } = queryTaskItems(listed, { query: list.query, tab: list.tab, kinds: list.kinds, sort: list.sort })
  const todayAt = list.tab === 'all' && list.sort === 'time-asc' ? todayIndex(items, now) : -1
  const openCount = all.filter(item => !item.completed && !item.past).length
  const overdueCount = all.filter(item => item.overdue).length
  const subtitle = ready && all.length ? `${openCount} việc cần làm${overdueCount ? ` · ${overdueCount} quá hạn` : ''}` : undefined
  const movableOverdue = items.slice(0, pinned).filter(item => item.event && item.kind !== 'interview' && !item.leaving)

  // Opening 'Tất cả' by time (from the tabs, the sort or a link) scrolls to today rather than leaving the reader at the
  // oldest item; later refreshes of the list leave the scroll alone.
  const scrollToToday = useRef(true)
  useEffect(() => {
    if (!scrollToToday.current || !ready) return
    scrollToToday.current = false
    todayRef.current?.scrollIntoView({ block: 'center' })
  })
  const selectTab = (tab: TaskTab) => { scrollToToday.current = true; list.setTab(tab) }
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

  const emptyText = !ready ? 'Đang tải công việc...'
    : list.filtersActive ? 'Không có mục nào khớp bộ lọc.'
      : list.tab === 'todo' ? 'Không còn việc nào cần làm.'
        : list.tab === 'done' ? 'Chưa có việc nào được đánh dấu xong.'
          : 'Chưa có công việc nào.'

  return <div className="page tasks-page">
    <PageHeader
      title="Danh sách công việc"
      subtitle={subtitle}
      action={<button type="button" className="primary tasks-add" onClick={addTask}><Plus size={18} aria-hidden="true" /> Thêm việc</button>}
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
          {option.label} <span className="count-pill">{tabCounts[option.value]}</span>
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
    {list.filtersActive && <div className="active-filter">
      <span>{items.length} kết quả phù hợp</span>
      <button type="button" onClick={list.clear}><X size={14} aria-hidden="true" /> Xóa bộ lọc</button>
    </div>}
    <section id="task-list-panel" className="table-panel task-list-panel" role="tabpanel" aria-label={TAB_OPTIONS.find(option => option.value === list.tab)?.label}>
      {items.length
        ? <ul className="task-list">
          {pinned > 0 && <li className="task-list-heading overdue">
            <span>Quá hạn <span className="count-pill">{pinned}</span></span>
            {movableOverdue.length > 0 && <button type="button" className="text-button" onClick={moveOverdueToToday}>
              <CalendarClock size={15} aria-hidden="true" /> Dời {movableOverdue.length > 1 ? 'tất cả ' : ''}sang hôm nay
            </button>}
          </li>}
          {items.map((item, index) => <Fragment key={item.key}>
            {pinned > 0 && index === pinned && <li className="task-list-heading">Sắp tới</li>}
            {index === todayAt && <li className="task-list-today" ref={todayRef}><span>Hôm nay</span></li>}
            <TaskListRow
              item={item}
              now={now}
              tab={list.tab}
              onOpen={open(item)}
              onToggle={() => tick(item)}
              onTomorrow={item.event && item.start ? () => moveEvent(item.event!, sameTimeOn(item.start!, now, 1)) : undefined}
              onApplied={item.deadline ? () => requestStatusChange(item.deadline!.application, 'APPLIED') : undefined}
            />
          </Fragment>)}
        </ul>
        : <div className="tasks-empty">
          <ListTodo aria-hidden="true" />
          <p>{emptyText}</p>
          {ready && (list.filtersActive
            ? <button type="button" className="secondary compact" onClick={list.clear}><X size={15} aria-hidden="true" /> Xóa bộ lọc</button>
            : list.tab !== 'done' && <button type="button" className="secondary compact" onClick={addTask}><Plus size={15} aria-hidden="true" /> Thêm việc</button>)}
        </div>}
    </section>
    <button type="button" className="primary tasks-fab" aria-label="Thêm việc" onClick={addTask}><Plus size={22} aria-hidden="true" /></button>
    {overlays}
    {statusModal}
  </div>
}

function TaskListRow({ item, now, tab, onOpen, onToggle, onTomorrow, onApplied }: {
  item: TaskListItem
  now: Date
  tab: TaskTab
  onOpen: (input: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void
  onToggle: () => void
  onTomorrow?: () => void
  onApplied?: () => void
}) {
  const { event, deadline } = item
  const when = whenLabel(item, now, tab)
  const label = event ? eventAriaLabel(event) : deadline ? deadlineAriaLabel(deadline, item.overdue) : `${TASK_KIND_LABEL[item.kind]}, chưa có hạn, ${item.title}, ${item.company ?? ''}`
  const done = item.completed || item.leaving
  const joinUrl = meetingUrl(event)
  const canMove = !!onTomorrow && item.kind !== 'interview' && !done
  return <li className={`task-list-row ${item.kind} ${eventColorClass(event?.color)} ${done ? 'completed' : ''} ${item.leaving ? 'leaving' : ''} ${item.overdue ? 'overdue' : ''} ${item.start ? '' : 'undated'}`}>
    {item.checkEvent
      ? <button
        type="button"
        className="calendar-check task-list-lead"
        aria-pressed={done}
        aria-label={`${done ? 'Mở lại' : 'Đánh dấu hoàn thành'}: ${item.title}`}
        title={done ? 'Mở lại' : 'Đánh dấu hoàn thành'}
        onClick={onToggle}
      >
        <span className="calendar-check-box" aria-hidden="true">{done && <Check size={11} strokeWidth={3} />}</span>
      </button>
      : <span className="task-list-lead" title={TASK_KIND_LABEL[item.kind]} aria-hidden="true">{item.kind === 'interview' ? <Video size={14} strokeWidth={2.25} /> : <Flag size={14} strokeWidth={2.25} />}</span>}
    <div className="task-list-face" role="button" tabIndex={0} aria-label={label} onClick={onOpen} onKeyDown={onOpen}>
      <span className="task-list-when">
        <span className="task-list-when-primary">{when.primary}</span>
        {when.secondary && <span>{when.secondary}</span>}
      </span>
      <span className="task-list-copy">
        <strong>{item.title}</strong>
        {item.company && <small className="task-list-company">{item.company}</small>}
        <small className="task-list-meta" aria-hidden="true">
          <span className="task-list-when-primary">{when.primary}</span>
          {[when.secondary, item.company].filter(Boolean).map(text => <span key={text}> · {text}</span>)}
        </small>
      </span>
      {!item.start && !done && <span className="task-list-open-hint" aria-hidden="true">Mở đơn <ArrowRight size={14} /></span>}
    </div>
    {(canMove || joinUrl || onApplied || item.event || item.deadline) && <div className="task-list-actions">
      {joinUrl && !item.past && <a className="secondary compact" href={joinUrl} target="_blank" rel="noopener noreferrer"><Video size={15} aria-hidden="true" /> Tham gia</a>}
      {canMove && <button type="button" className="secondary compact" onClick={onTomorrow}><CalendarClock size={15} aria-hidden="true" /> Dời sang mai</button>}
      {onApplied && <button type="button" className="secondary compact" onClick={onApplied}><Send size={15} aria-hidden="true" /> Đã nộp</button>}
      {(item.event || item.deadline) && <button type="button" className="icon-button" aria-label={`Thêm thao tác: ${item.title}`} title="Thêm thao tác" onClick={onOpen}><MoreHorizontal size={18} aria-hidden="true" /></button>}
    </div>}
  </li>
}
