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

/**
 * Read top to bottom, from "now" to "over time": greeting → key numbers → setup checklist (while unfinished) → what to do
 * next → [tasks | upcoming interviews and this week] → the application pipeline (once there is an application) →
 * statistics (tasks per week, the year of completed work).
 */
export function Dashboard({ data, now, nextActions, taskGroups, taskWeeks, completionYear, setupSteps, showSetupCard, onDismissSetup, onCompleteTask }: DashboardProps) {
  const hasApplications = data.apps.length > 0
  return <div className="page dashboard-page">
    <DashboardGreeting now={now} summary={summarySentence(data)} />
    <KpiGrid data={data} now={now} />
    {showSetupCard && <SetupCard steps={setupSteps} onDismiss={onDismissSetup} />}
    <NextStrip actions={nextActions} />
    <div className="dashboard-main">
      <TasksPanel groups={taskGroups} undatedCount={data.undatedTaskCount} hasApplications={hasApplications} calendarHref={data.calendarHref} onComplete={onCompleteTask} />
      <div className="dashboard-aside">
        <SchedulePanel interviews={data.interviews} now={now} calendarHref={data.calendarHref} />
        <WeekDonut week={taskWeeks.find(week => week.current)} />
      </div>
    </div>
    {hasApplications && <StatusPipeline counts={data.statusCounts} total={data.apps.length} />}
    <section className="dashboard-stats" aria-labelledby="dashboard-stats-title">
      <h2 id="dashboard-stats-title" className="dashboard-section-title">Thống kê</h2>
      <TaskWeeksChart weeks={taskWeeks} />
      <CompletionHeatmap year={completionYear} />
    </section>
  </div>
}
