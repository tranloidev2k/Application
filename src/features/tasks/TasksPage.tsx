'use client'

import { useMemo } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { Check, ChevronDown, Flag, ListTodo, Plus, Search, Video, X } from 'lucide-react'
import { Application } from '../../types'
import type { ToastFn, UpdateApplicationFn } from '../../context/AppDataContext'
import { EmptyMini } from '../../components/ui/EmptyMini'
import { PageHeader } from '../../components/layout/PageHeader'
import { useMinuteClock } from '../../hooks/useMinuteClock'
import { pad2 } from '../../utils/date'
import { eventColorClass } from '../../utils/eventColors'
import { anchorOf, deadlineAriaLabel, eventAriaLabel, eventTimeRange, WEEKDAY_SHORT } from '../calendar/calendarUtils'
import { useEventOverlays } from '../calendar/useEventOverlays'
import { queryTaskItems, RANGE_OPTIONS, SORT_OPTIONS, TASK_KIND_LABEL, TASK_KINDS, TaskListItem, TaskSort, toTaskItems } from './taskListQuery'
import { useTaskListQuery } from './useTaskListQuery'

/** 'T5, 10/12' (with the year when it is not the current one). */
const formatShortDate = (date: Date, now: Date) =>
  `${WEEKDAY_SHORT[date.getDay()]}, ${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}${date.getFullYear() === now.getFullYear() ? '' : `/${date.getFullYear()}`}`

/**
 * 'Danh sách công việc': every calendar item (personal tasks, application tasks, interviews and deadlines) as one flat,
 * sortable list. Rows open the calendar's own popovers, so editing, moving, recolouring and deleting work as there.
 */
export function TasksPage({ applications, ready, navigate, updateApplication, toast }: {
  applications: Application[]
  ready: boolean
  navigate: (path: string) => void
  updateApplication: UpdateApplicationFn
  toast: ToastFn
}) {
  const now = useMinuteClock()
  const { events, deadlinesByDay, openCreate, openEvent, openDeadline, toggleTask, overlays } = useEventOverlays({ applications, now, navigate, updateApplication, toast })
  const list = useTaskListQuery()
  const all = useMemo(() => toTaskItems(events, deadlinesByDay, now), [events, deadlinesByDay, now])
  const { total, kindCounts, items } = queryTaskItems(all, { query: list.query, range: list.range, kinds: list.kinds, hideCompleted: list.hideCompleted, sort: list.sort, now })
  const overdueCount = all.filter(item => item.overdue).length
  const subtitle = ready && all.length ? `${all.length} mục · ${overdueCount} quá hạn` : undefined

  const toggleKind = (kind: TaskListItem['kind']) => list.setKinds(list.kinds.includes(kind)
    ? list.kinds.filter(item => item !== kind)
    : TASK_KINDS.filter(item => item === kind || list.kinds.includes(item)))

  const open = (item: TaskListItem) => (input: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => {
    if ('key' in input) {
      if (input.key !== 'Enter' && input.key !== ' ') return
      input.preventDefault()
    }
    if (item.event) openEvent(item.event, anchorOf(input), input.currentTarget)
    else if (item.deadline) openDeadline(item.deadline, anchorOf(input), input.currentTarget)
  }

  return <div className="page tasks-page">
    <PageHeader
      title="Danh sách công việc"
      subtitle={subtitle}
      action={<button type="button" className="primary" onClick={() => openCreate(new Date())}><Plus size={18} aria-hidden="true" /> Thêm việc</button>}
    />
    <div className="filter-bar tasks-filter-bar">
      <label className="search-box">
        <Search size={18} aria-hidden="true" />
        <input aria-label="Tìm kiếm" placeholder="Tìm tên việc hoặc công ty..." value={list.query} onChange={event => list.setQuery(event.target.value)} />
      </label>
      <label className="select-control sort-control">
        <span className="select-prefix" aria-hidden="true">Sắp xếp:</span>
        <select aria-label="Sắp xếp" value={list.sort} onChange={event => list.setSort(event.target.value as TaskSort)}>
          {SORT_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <ChevronDown size={15} aria-hidden="true" />
      </label>
    </div>
    <div className="status-tabs tasks-tabs" role="group" aria-label="Lọc công việc">
      {RANGE_OPTIONS.map(option => <button key={option.value} type="button" className="chip status-tab" aria-pressed={list.range === option.value} onClick={() => list.setRange(option.value)}>
        {option.label}
      </button>)}
      <span className="status-tabs-divider" aria-hidden="true" />
      <button type="button" className="chip status-tab" aria-pressed={!list.kinds.length} onClick={() => list.setKinds([])}>
        Mọi loại <span className="count-pill">{total}</span>
      </button>
      {TASK_KINDS.map(kind => <button key={kind} type="button" className={`chip status-tab task-kind-chip ${kind}`} aria-pressed={list.kinds.includes(kind)} onClick={() => toggleKind(kind)}>
        <span className="calendar-legend-dot" aria-hidden="true" />
        {TASK_KIND_LABEL[kind]} <span className="count-pill">{kindCounts[kind]}</span>
      </button>)}
      <span className="status-tabs-divider" aria-hidden="true" />
      <button type="button" className="chip status-tab" aria-pressed={list.hideCompleted} onClick={() => list.setHideCompleted(!list.hideCompleted)}>
        Ẩn việc đã xong
      </button>
    </div>
    {list.filtersActive && <div className="active-filter">
      <span>{items.length} kết quả phù hợp</span>
      <button type="button" onClick={list.clear}><X size={14} aria-hidden="true" /> Xóa bộ lọc</button>
    </div>}
    <section className="table-panel task-list-panel" aria-label="Danh sách công việc">
      {items.length
        ? <ul className="task-list">
          {items.map(item => <TaskListRow key={item.key} item={item} now={now} onOpen={open(item)} onToggle={() => item.event && toggleTask(item.event)} />)}
        </ul>
        : <EmptyMini icon={<ListTodo />} text={!ready ? 'Đang tải công việc...' : all.length ? 'Không có mục nào khớp bộ lọc.' : 'Chưa có công việc nào.'} />}
    </section>
    {overlays}
  </div>
}

function TaskListRow({ item, now, onOpen, onToggle }: {
  item: TaskListItem
  now: Date
  onOpen: (input: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void
  onToggle: () => void
}) {
  const { event, deadline } = item
  const time = event ? eventTimeRange(event) : 'Cả ngày'
  const label = event ? eventAriaLabel(event) : deadline ? deadlineAriaLabel(deadline, item.overdue) : item.title
  return <li className={`task-list-row ${item.kind} ${eventColorClass(event?.color)} ${item.completed ? 'completed' : ''} ${item.overdue ? 'overdue' : ''}`}>
    {item.kind === 'interview' || item.kind === 'deadline'
      ? <span className="task-list-lead" aria-hidden="true">{item.kind === 'interview' ? <Video size={14} strokeWidth={2.25} /> : <Flag size={14} strokeWidth={2.25} />}</span>
      : <button
        type="button"
        className="calendar-check task-list-lead"
        aria-pressed={item.completed}
        aria-label={`Đánh dấu hoàn thành: ${item.title}`}
        title={item.completed ? 'Mở lại' : 'Đánh dấu hoàn thành'}
        onClick={onToggle}
      >
        <span className="calendar-check-box" aria-hidden="true">{item.completed && <Check size={11} strokeWidth={3} />}</span>
      </button>}
    <div className="task-list-face" role="button" tabIndex={0} aria-label={label} onClick={onOpen} onKeyDown={onOpen}>
      <span className="task-list-when">
        <time dateTime={item.start.toISOString()}>{formatShortDate(item.start, now)}</time>
        <span>{time}</span>
      </span>
      <span className="task-list-copy">
        <strong>{item.title}</strong>
        {item.company && <small>{item.company}</small>}
      </span>
      {item.overdue && <span className="task-list-flag">Quá hạn</span>}
      <span className="task-list-kind">{TASK_KIND_LABEL[item.kind]}</span>
    </div>
  </li>
}
