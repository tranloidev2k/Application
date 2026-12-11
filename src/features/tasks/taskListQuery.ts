import { Application } from '../../types'
import { calendarDateKey, calendarDayDiff, formatTime, pad2 } from '../../utils/date'
import { calendarEventEnd, calendarEventKey, CalendarDeadline, CalendarEvent, CalendarEventKind, eventTimeRange, formatDuration, KIND_LABEL, WEEKDAY_SHORT } from '../calendar/calendarUtils'

export type TaskKind = CalendarEventKind | 'deadline'
/** 'Cần làm' (open work, overdue pinned on top), 'Đã xong', 'Tất cả'. */
export type TaskTab = 'todo' | 'done' | 'all'
export type TaskSort = 'time-asc' | 'time-desc' | 'title-asc' | 'title-desc' | 'kind'

/**
 * One row of the task list: a calendar event, a SAVED application's deadline (a whole day, read-only) or an application
 * task with no due time (no place on the calendar, so it lives here and on its application).
 */
export type TaskListItem = {
  key: string
  kind: TaskKind
  title: string
  company?: string
  /** Null for a task with no due time. */
  start: Date | null
  /** Events: their end; deadlines: the end of their day; null with no due time. */
  end: Date | null
  completed: boolean
  completedAt: Date | null
  /** An open task whose start has passed, or a deadline whose day has passed. Interviews are never overdue. */
  overdue: boolean
  /** An interview that has ended: nothing left to do, so it stays out of 'Cần làm'. */
  past: boolean
  application?: Application
  /** Opens the calendar popover (dated events only). */
  event?: CalendarEvent
  deadline?: CalendarDeadline
  /** What the tick acts on: the event itself, or a stand-in for an undated application task. */
  checkEvent?: CalendarEvent
  /** Just ticked off in 'Cần làm': still listed, struck through, for a moment before it leaves. */
  leaving?: boolean
}

/** Kinds in the order of the 'Loại' sort and of the kind filter. */
export const TASK_KINDS: TaskKind[] = ['interview', 'task', 'personal', 'deadline']
export const TASK_KIND_LABEL: Record<TaskKind, string> = { ...KIND_LABEL, deadline: 'Hạn nộp' }

export const TAB_OPTIONS: { value: TaskTab; label: string }[] = [
  { value: 'todo', label: 'Cần làm' },
  { value: 'done', label: 'Đã xong' },
  { value: 'all', label: 'Tất cả' },
]

export const SORT_OPTIONS: { value: TaskSort; label: string }[] = [
  { value: 'time-asc', label: 'Thời gian (gần → xa)' },
  { value: 'time-desc', label: 'Thời gian (xa → gần)' },
  { value: 'title-asc', label: 'Tên (A → Z)' },
  { value: 'title-desc', label: 'Tên (Z → A)' },
  { value: 'kind', label: 'Loại' },
]

/** '?tab=', or the older '?range=' (upcoming / overdue / all), so saved links keep working; anything else is 'Cần làm'. */
export function parseTab(tab: string | null, legacyRange: string | null): TaskTab {
  if (tab === 'done' || tab === 'all') return tab
  if (!tab && legacyRange === 'all') return 'all'
  return 'todo'
}
export const parseSort = (value: string | null): TaskSort => SORT_OPTIONS.some(option => option.value === value) ? value as TaskSort : 'time-asc'
/** '?kind=interview,task' → valid kinds in canonical order; unknown values are dropped. */
export function parseKinds(value: string | null): TaskKind[] {
  const wanted = new Set((value || '').split(','))
  return TASK_KINDS.filter(kind => wanted.has(kind))
}

/** Every event, deadline and undated application task as one flat list (unsorted). `now` decides what is overdue. */
export function toTaskItems(events: CalendarEvent[], deadlinesByDay: Map<string, CalendarDeadline[]>, applications: Application[], now: Date): TaskListItem[] {
  const nowTime = now.getTime()
  const todayKey = calendarDateKey(now)
  const items: TaskListItem[] = events.map(event => {
    const start = new Date(event.startsAt)
    const end = calendarEventEnd(event)
    const completed = !!event.completedAt
    return {
      key: calendarEventKey(event),
      kind: event.kind,
      title: event.title,
      company: event.application?.companyName,
      start,
      end,
      completed,
      completedAt: event.completedAt ? new Date(event.completedAt) : null,
      overdue: event.kind !== 'interview' && !completed && start.getTime() < nowTime,
      past: event.kind === 'interview' && end.getTime() < nowTime,
      application: event.application,
      event,
      checkEvent: event.kind === 'interview' ? undefined : event,
    }
  })
  for (const deadlines of deadlinesByDay.values()) {
    for (const deadline of deadlines) {
      items.push({
        key: `deadline-${deadline.id}`,
        kind: 'deadline',
        title: `Hạn nộp · ${deadline.application.companyName}`,
        company: deadline.application.jobTitle,
        start: new Date(`${deadline.dayKey}T00:00:00`),
        end: new Date(`${deadline.dayKey}T23:59:59`),
        completed: false,
        completedAt: null,
        overdue: deadline.dayKey < todayKey,
        past: false,
        application: deadline.application,
        deadline,
      })
    }
  }
  for (const application of applications) {
    if (application.deletedAt) continue
    for (const task of application.tasks) {
      if (task.dueAt) continue
      items.push({
        key: `undated-${application.id}-${task.id}`,
        kind: 'task',
        title: task.title,
        company: application.companyName,
        start: null,
        end: null,
        completed: !!task.completedAt,
        completedAt: task.completedAt ? new Date(task.completedAt) : null,
        overdue: false,
        past: false,
        application,
        // Only the tick reads this stand-in (its id, application and task); it never reaches the calendar popover.
        checkEvent: { id: task.id, kind: 'task', title: task.title, startsAt: '', completedAt: task.completedAt, application, task },
      })
    }
  }
  return items
}

const inTab = (item: TaskListItem, tab: TaskTab) => {
  if (tab === 'done') return item.completed
  if (tab === 'todo') return !item.completed && !item.past
  return true
}

const matchesQuery = (item: TaskListItem, query: string) => {
  const needle = query.trim().toLocaleLowerCase('vi')
  return !needle || [item.title, item.company].some(text => text?.toLocaleLowerCase('vi').includes(needle))
}

/** Dated items first, then those with no due time; among dated ones, by start, then end. */
const byTime = (a: TaskListItem, b: TaskListItem) => {
  if (!a.start || !b.start) return a.start ? -1 : b.start ? 1 : 0
  return a.start.getTime() - b.start.getTime() || (a.end?.getTime() ?? 0) - (b.end?.getTime() ?? 0)
}
const byTitle = (a: TaskListItem, b: TaskListItem) => a.title.localeCompare(b.title, 'vi', { sensitivity: 'base' })
/** 'Đã xong' reads 'near → far' from now: the latest completion first. */
const byCompletion = (a: TaskListItem, b: TaskListItem) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0)

export function sortTaskItems(items: TaskListItem[], sort: TaskSort, tab: TaskTab = 'all') {
  const sorted = [...items]
  const time = tab === 'done' ? byCompletion : byTime
  switch (sort) {
    // Undated items stay last either way.
    case 'time-desc': return sorted.sort((a, b) => tab === 'done' ? -time(a, b) : (!a.start || !b.start) ? byTime(a, b) : byTime(b, a))
    case 'title-asc': return sorted.sort((a, b) => byTitle(a, b) || time(a, b))
    case 'title-desc': return sorted.sort((a, b) => byTitle(b, a) || time(a, b))
    case 'kind': return sorted.sort((a, b) => TASK_KINDS.indexOf(a.kind) - TASK_KINDS.indexOf(b.kind) || time(a, b))
    default: return sorted.sort(time)
  }
}

/**
 * Search and kind filters, then the tab. Counts per tab (after search and kinds) and per kind (after search and tab)
 * feed the tabs and the 'Loại' menu. In 'Cần làm' overdue items are pinned on top whatever the sort (`pinned` of them).
 */
export function queryTaskItems(items: TaskListItem[], { query, tab, kinds, sort }: {
  query: string
  tab: TaskTab
  kinds: TaskKind[]
  sort: TaskSort
}) {
  const searched = items.filter(item => matchesQuery(item, query))
  const ofKind = kinds.length ? searched.filter(item => kinds.includes(item.kind)) : searched
  const tabCounts = Object.fromEntries(TAB_OPTIONS.map(option => [option.value, ofKind.filter(item => inTab(item, option.value)).length])) as Record<TaskTab, number>
  const inThisTab = searched.filter(item => inTab(item, tab))
  const kindCounts = Object.fromEntries(TASK_KINDS.map(kind => [kind, inThisTab.filter(item => item.kind === kind).length])) as Record<TaskKind, number>
  const shown = ofKind.filter(item => inTab(item, tab))
  if (tab !== 'todo') return { tabCounts, kindCounts, items: sortTaskItems(shown, sort, tab), pinned: 0 }
  const overdue = sortTaskItems(shown.filter(item => item.overdue), sort, tab)
  const rest = sortTaskItems(shown.filter(item => !item.overdue), sort, tab)
  return { tabCounts, kindCounts, items: [...overdue, ...rest], pinned: overdue.length }
}

/** Index of the first item from today on, where 'Tất cả' sorted by time draws its 'Hôm nay' line (-1: none). */
export function todayIndex(items: TaskListItem[], now: Date) {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const index = items.findIndex(item => !item.start || item.start.getTime() >= startOfToday)
  return index <= 0 ? -1 : index
}

const shortDate = (date: Date, now: Date) =>
  `${WEEKDAY_SHORT[date.getDay()]}, ${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}${date.getFullYear() === now.getFullYear() ? '' : `/${date.getFullYear()}`}`
/** '[N23] Ôn pandas' → { tag: 'N23', text: 'Ôn pandas' }: a short bracketed code at the start is shown as its own chip. */
export function splitTitleTag(title: string): { tag?: string; text: string } {
  const match = /^\[([^\]\s][^\]]{0,11})\]\s*(.+)$/.exec(title.trim())
  return match ? { tag: match[1], text: match[2] } : { text: title }
}

/** One line that sums up a note: its first list item (without the bullet), else its first line; backticks dropped. */
export function noteExcerpt(note?: string) {
  if (!note?.trim()) return ''
  const lines = note.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const item = lines.find(line => /^([•\-*]|\d+[.)])\s+/.test(line))
  return (item ?? lines[0]).replace(/^([•\-*]|\d+[.)])\s+/, '').replace(/`/g, '')
}

/** The day an item is listed under: when it was done in 'Đã xong', else its start; null with no due time. */
export const listedDay = (item: TaskListItem, tab: TaskTab) => tab === 'done' && item.completedAt ? item.completedAt : item.start

/**
 * The time column of a row: the time range (or 'Cả ngày' / 'Chưa có hạn') and, under it, the duration, how late it
 * is, or in 'Đã xong' the due day it had.
 */
export function rowTime(item: TaskListItem, now: Date, tab: TaskTab): { primary: string; secondary: string; late: boolean } {
  if (tab === 'done' && item.completedAt) return { primary: `Xong ${formatTime(item.completedAt)}`, secondary: item.start ? `Hạn ${shortDate(item.start, now)}` : 'Chưa có hạn', late: false }
  if (!item.start) return { primary: 'Chưa có hạn', secondary: '', late: false }
  const primary = item.event ? eventTimeRange(item.event) : 'Cả ngày'
  if (item.overdue) {
    const diff = calendarDayDiff(item.start, now)
    return { primary, secondary: diff < 0 ? `Trễ ${-diff} ngày` : `Trễ từ ${formatTime(item.start)}`, late: true }
  }
  const minutes = item.event && item.end ? Math.round((item.end.getTime() - item.start.getTime()) / 60000) : 0
  return { primary, secondary: minutes > 0 ? formatDuration(minutes) : '', late: false }
}

/**
 * Today at a glance for the summary card: how many of today's checkable tasks are done, and the next open item from
 * today on (overdue ones aside).
 */
export function todaySummary(items: TaskListItem[], now: Date) {
  const todayKey = calendarDateKey(now)
  const today = items.filter(item => item.start && calendarDateKey(item.start) === todayKey)
  const checkable = today.filter(item => item.checkEvent)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const next = items
    .filter(item => item.start && !item.completed && !item.past && !item.overdue && item.start.getTime() >= startOfToday)
    .sort(byTime)[0]
  return { total: checkable.length, done: checkable.filter(item => item.completed).length, todayCount: today.length, next }
}
