'use client'

import Link from 'next/link'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { EmptyMini } from '../../components/ui/EmptyMini'
import type { TaskGroup, TaskItem } from './dashboardData'
import { PanelHeader } from './PanelHeader'
import { TaskRow } from './TaskRow'

type TasksPanelProps = { groups: TaskGroup[]; laterCount: number; undatedCount: number; hasApplications: boolean; onComplete: (item: TaskItem) => void }

/**
 * 'Hôm nay và quá hạn': open tasks that are overdue or due today. The rest of the week, and tasks with no due date, are
 * one link away on 'Công việc' (undated tasks stay out of the list, spec F06).
 */
export function TasksPanel({ groups, laterCount, undatedCount, hasApplications, onComplete }: TasksPanelProps) {
  return <section className="panel task-panel" aria-labelledby="tasks-title">
    <PanelHeader id="tasks-title" title="Hôm nay và quá hạn" action="Tất cả công việc" href="/tasks" />
    {groups.length
      ? groups.map(group => <div key={group.key} className={`task-group ${group.key}`}>
        <h3 className="task-group-title" id={`task-group-${group.key}`}>{group.label}<span className="count-pill">{group.items.length}</span></h3>
        <ul className="panel-list" aria-labelledby={`task-group-${group.key}`}>
          {group.items.map(item => <TaskRow key={`${item.kind}-${item.id}`} item={item} onComplete={onComplete} />)}
        </ul>
      </div>)
      : <EmptyMini icon={<CheckCircle2 />} text={hasApplications ? 'Hôm nay không còn việc nào đến hạn.' : 'Việc cần làm của từng đơn sẽ hiện ở đây.'} />}
    {laterCount > 0 && <Link className="ghost-row" href="/tasks">{laterCount} việc khác trong tuần này<ArrowRight size={15} aria-hidden="true" /></Link>}
    {undatedCount > 0 && <Link className="ghost-row" href="/tasks">+{undatedCount} việc chưa đặt hạn<ArrowRight size={15} aria-hidden="true" /></Link>}
  </section>
}
