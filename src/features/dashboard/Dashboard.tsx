'use client'

import { ChevronDown } from 'lucide-react'
import type { CompletionYear, DashboardData, NextAction, TaskGroup, TaskItem, TaskWeek } from './dashboardData'
import { summarySentence } from './dashboardData'
import type { SetupStep } from './onboardingSteps'
import { useStoredFlag } from '../../hooks/useStoredFlag'
import { clearStoredFlag, STATS_OPEN_FLAG, writeStoredFlag } from '../../utils/storedFlag'
import { DashboardGreeting } from './DashboardGreeting'
import { KpiGrid } from './KpiGrid'
import { NextStrip } from './NextStrip'
import { SchedulePanel } from './SchedulePanel'
import { SetupCard } from './SetupCard'
import { StatusPipeline } from './StatusPipeline'
import { TasksPanel } from './TasksPanel'
import { TaskWeeksChart } from './TaskWeeksChart'
import { CompletionHeatmap } from './CompletionHeatmap'
import { WeekDonut } from './WeekDonut'

type DashboardProps = {
  data: DashboardData
  now: Date
  nextActions: NextAction[]
  taskGroups: TaskGroup[]
  taskWeeks: TaskWeek[]
  completionYear: CompletionYear
  setupSteps: SetupStep[]
  showSetupCard: boolean
  onDismissSetup: () => void
  onCompleteTask: (item: TaskItem) => void
}

/**
 * 'Hôm nay': answers "what do I do today". Greeting → key numbers (once there is an application) → setup checklist
 * (while unfinished) → what to do next → [today and overdue | upcoming interviews]. The longer view (the pipeline, this
 * week, tasks per week, the year of completed work) sits in 'Thống kê', closed until opened; the choice is remembered.
 */
export function Dashboard({ data, now, nextActions, taskGroups, taskWeeks, completionYear, setupSteps, showSetupCard, onDismissSetup, onCompleteTask }: DashboardProps) {
  const hasApplications = data.apps.length > 0
  const statsOpen = useStoredFlag(STATS_OPEN_FLAG)
  const weekCount = taskGroups.find(group => group.key === 'week')?.items.length ?? 0
  return <div className="page dashboard-page">
    <DashboardGreeting now={now} summary={summarySentence(data)} />
    {hasApplications && <KpiGrid data={data} now={now} />}
    {showSetupCard && <SetupCard steps={setupSteps} onDismiss={onDismissSetup} />}
    <NextStrip actions={nextActions} />
    <div className="dashboard-main">
      <TasksPanel
        groups={taskGroups.filter(group => group.key !== 'week')}
        laterCount={weekCount}
        undatedCount={data.undatedTaskCount}
        hasApplications={hasApplications}
        onComplete={onCompleteTask}
      />
      <SchedulePanel interviews={data.interviews} now={now} calendarHref={data.calendarHref} />
    </div>
    <details
      className="dashboard-stats"
      open={statsOpen}
      onToggle={event => {
        const open = event.currentTarget.open
        if (open !== statsOpen) (open ? writeStoredFlag : clearStoredFlag)(STATS_OPEN_FLAG)
      }}
    >
      <summary className="dashboard-stats-summary">
        <span className="dashboard-section-title">Thống kê</span>
        <ChevronDown className="dashboard-stats-chevron" size={16} aria-hidden="true" />
      </summary>
      <div className="dashboard-stats-body">
        {hasApplications && <StatusPipeline counts={data.statusCounts} total={data.apps.length} />}
        <WeekDonut week={taskWeeks.find(week => week.current)} />
        <TaskWeeksChart weeks={taskWeeks} />
        <CompletionHeatmap year={completionYear} />
      </div>
    </details>
  </div>
}
