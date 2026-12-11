import { PageHeader } from '../../components/layout/PageHeader'

const ROWS = [
  { day: true, title: '62%', sub: '38%' },
  { day: false, title: '48%', sub: '30%' },
  { day: true, title: '70%', sub: '44%' },
  { day: false, title: '55%', sub: '26%' },
  { day: true, title: '40%', sub: '34%' },
  { day: false, title: '66%', sub: '40%' },
]

/** The 'Hôm nay' card and agenda rows while the tasks load, laid out like the real ones so nothing jumps when they land. */
export function TasksListSkeleton() {
  return <div className="tasks-skeleton" aria-busy="true">
    <span className="sr-only" role="status">Đang tải công việc…</span>
    <div className="today-summary" aria-hidden="true">
      <div>
        <span className="skeleton sk-date" />
        <span className="skeleton sk-status" />
        <span className="skeleton sk-bar" />
      </div>
      <span className="skeleton sk-next" />
    </div>
    <div className="table-panel task-list-panel" aria-hidden="true">
      <ul className="task-list">
        {ROWS.map((row, index) => <li key={index} className={`task-list-row ${row.day && index ? 'day-start' : ''}`}>
          <span className="task-day">{row.day && <span className="skeleton sk-day" />}</span>
          <span className="task-list-lead"><span className="skeleton sk-check" /></span>
          <span className="sk-row-main">
            <span className="skeleton sk-title" style={{ width: row.title }} />
            <span className="skeleton sk-sub" style={{ width: row.sub }} />
          </span>
          <span className="sk-row-time"><span className="skeleton sk-time" /></span>
        </li>)}
      </ul>
    </div>
  </div>
}

/** The whole page before the route has rendered (the Suspense fallback): header, toolbar and the list skeleton. */
export function TasksSkeleton() {
  return <div className="page tasks-page">
    <PageHeader title="Danh sách công việc" action={<span className="skeleton sk-add" aria-hidden="true" />} />
    <div className="tasks-toolbar" aria-hidden="true">
      <span className="skeleton sk-tabs" />
      <span className="skeleton sk-search" />
      <span className="sk-controls"><span className="skeleton sk-select" /><span className="skeleton sk-select" /></span>
    </div>
    <TasksListSkeleton />
  </div>
}
