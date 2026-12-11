'use client'

import type { CompletionYear, DashboardData, NextAction, TaskGroup, TaskItem, TaskWeek } from './dashboardData'
import { summarySentence } from './dashboardData'
import type { SetupStep } from './onboardingSteps'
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

/** Order: greeting → next strip → KPI tiles → [tasks | schedule] → [this week | tasks per week] → year heatmap → pipeline (only once there is an application). */
export function Dashboard({ data, now, nextActions, taskGroups, taskWeeks, completionYear, setupSteps, showSetupCard, onDismissSetup, onCompleteTask }: DashboardProps) {
  const hasApplications = data.apps.length > 0
  return <div className="page dashboard-page">
    <DashboardGreeting now={now} summary={summarySentence(data)} />
    <NextStrip actions={nextActions} />
    <KpiGrid data={data} now={now} />
    {showSetupCard && <SetupCard steps={setupSteps} onDismiss={onDismissSetup} />}
    <div className="dashboard-grid">
      <TasksPanel groups={taskGroups} undatedCount={data.undatedTaskCount} hasApplications={hasApplications} calendarHref={data.calendarHref} onComplete={onCompleteTask} />
      <SchedulePanel interviews={data.interviews} now={now} calendarHref={data.calendarHref} />
    </div>
    <div className="dashboard-charts">
      <WeekDonut week={taskWeeks.find(week => week.current)} />
      <TaskWeeksChart weeks={taskWeeks} />
    </div>
    <CompletionHeatmap year={completionYear} />
    {hasApplications && <StatusPipeline counts={data.statusCounts} total={data.apps.length} />}
  </div>
}
