import { calendarDateKey } from '../../utils/date'
import { calendarEventEnd, calendarEventKey, CalendarDeadline, CalendarEvent, CalendarEventKind, KIND_LABEL } from '../calendar/calendarUtils'

export type TaskKind = CalendarEventKind | 'deadline'
export type TaskRange = 'upcoming' | 'overdue' | 'all'
export type TaskSort = 'time-asc' | 'time-desc' | 'title-asc' | 'title-desc' | 'kind'

/** One row of the task list: a calendar event or a SAVED application's deadline (a whole day, read-only). */
export type TaskListItem = {
  key: string
  kind: TaskKind
  title: string
  company?: string
  start: Date
  /** Events: their end; deadlines: the end of their day. */
  end: Date
  completed: boolean
  /** An open task whose start has passed, or a deadline whose day has passed. Interviews are never overdue. */
  overdue: boolean
  event?: CalendarEvent
  deadline?: CalendarDeadline
}

/** Kinds in the order of the 'Loại' sort and of the filter chips. */
export const TASK_KINDS: TaskKind[] = ['interview', 'task', 'personal', 'deadline']
export const TASK_KIND_LABEL: Record<TaskKind, string> = { ...KIND_LABEL, deadline: 'Hạn nộp' }

export const RANGE_OPTIONS: { value: TaskRange; label: string }[] = [
  { value: 'upcoming', label: 'Sắp tới' },
  { value: 'overdue', label: 'Quá hạn' },
  { value: 'all', label: 'Tất cả thời gian' },
]

export const SORT_OPTIONS: { value: TaskSort; label: string }[] = [
  { value: 'time-asc', label: 'Thời gian (gần → xa)' },
  { value: 'time-desc', label: 'Thời gian (xa → gần)' },
  { value: 'title-asc', label: 'Tên (A → Z)' },
  { value: 'title-desc', label: 'Tên (Z → A)' },
  { value: 'kind', label: 'Loại' },
]

export const parseRange = (value: string | null): TaskRange => RANGE_OPTIONS.some(option => option.value === value) ? value as TaskRange : 'upcoming'
export const parseSort = (value: string | null): TaskSort => SORT_OPTIONS.some(option => option.value === value) ? value as TaskSort : 'time-asc'
/** '?kind=interview,task' → valid kinds in canonical order; unknown values are dropped. */
export function parseKinds(value: string | null): TaskKind[] {
  const wanted = new Set((value || '').split(','))
  return TASK_KINDS.filter(kind => wanted.has(kind))
}

/** Every event and deadline as one flat list (unsorted). `now` decides which items are overdue. */
export function toTaskItems(events: CalendarEvent[], deadlinesByDay: Map<string, CalendarDeadline[]>, now: Date): TaskListItem[] {
  const nowTime = now.getTime()
  const todayKey = calendarDateKey(now)
  const items: TaskListItem[] = events.map(event => {
    const start = new Date(event.startsAt)
    const completed = !!event.completedAt
    return {
      key: calendarEventKey(event),
      kind: event.kind,
      title: event.title,
      company: event.application?.companyName,
      start,
      end: calendarEventEnd(event),
      completed,
      overdue: event.kind !== 'interview' && !completed && start.getTime() < nowTime,
      event,
    }
  })
  for (const deadlines of deadlinesByDay.values()) {
    for (const deadline of deadlines) {
      const start = new Date(`${deadline.dayKey}T00:00:00`)
      items.push({
        key: `deadline-${deadline.id}`,
        kind: 'deadline',
        title: `Hạn nộp · ${deadline.application.companyName}`,
        company: deadline.application.jobTitle,
        start,
        end: new Date(`${deadline.dayKey}T23:59:59`),
        completed: false,
        overdue: deadline.dayKey < todayKey,
        deadline,
      })
    }
  }
  return items
}

const inRange = (item: TaskListItem, range: TaskRange, now: Date) => {
  if (range === 'overdue') return item.overdue
  if (range === 'upcoming') return !item.overdue && item.end.getTime() >= now.getTime()
  return true
}

const matchesQuery = (item: TaskListItem, query: string) => {
  const needle = query.trim().toLocaleLowerCase('vi')
  return !needle || [item.title, item.company].some(text => text?.toLocaleLowerCase('vi').includes(needle))
}

const byTime = (a: TaskListItem, b: TaskListItem) => a.start.getTime() - b.start.getTime() || a.end.getTime() - b.end.getTime()
const byTitle = (a: TaskListItem, b: TaskListItem) => a.title.localeCompare(b.title, 'vi', { sensitivity: 'base' })

export function sortTaskItems(items: TaskListItem[], sort: TaskSort) {
  const sorted = [...items]
  switch (sort) {
    case 'time-desc': return sorted.sort((a, b) => byTime(b, a))
    case 'title-asc': return sorted.sort((a, b) => byTitle(a, b) || byTime(a, b))
    case 'title-desc': return sorted.sort((a, b) => byTitle(b, a) || byTime(a, b))
    case 'kind': return sorted.sort((a, b) => TASK_KINDS.indexOf(a.kind) - TASK_KINDS.indexOf(b.kind) || byTime(a, b))
    default: return sorted.sort(byTime)
  }
}

/**
 * Applies the search, time range and 'hide completed' filters, then counts each kind (for the chips), then the kind
 * filter and the sort.
 */
export function queryTaskItems(items: TaskListItem[], { query, range, kinds, hideCompleted, sort, now }: {
  query: string
  range: TaskRange
  kinds: TaskKind[]
  hideCompleted: boolean
  sort: TaskSort
  now: Date
}) {
  const scoped = items.filter(item => matchesQuery(item, query) && inRange(item, range, now) && !(hideCompleted && item.completed))
  const kindCounts = Object.fromEntries(TASK_KINDS.map(kind => [kind, 0])) as Record<TaskKind, number>
  for (const item of scoped) kindCounts[item.kind]++
  const filtered = kinds.length ? scoped.filter(item => kinds.includes(item.kind)) : scoped
  return { total: scoped.length, kindCounts, items: sortTaskItems(filtered, sort) }
}
