'use client'

import { formatWeekdayDate } from '../../utils/date'
import { greetingFor } from './dashboardData'

/** Replaces the page title: a time-of-day greeting, then today's date and one sentence about what is pending. Client-only (clock). */
export function DashboardGreeting({ now, summary }: { now: Date; summary?: string }) {
  return <header className="dashboard-greeting">
    <h1>{greetingFor(now)}</h1>
    <p className="dashboard-summary"><time className="dashboard-date" dateTime={now.toISOString().slice(0, 10)}>{formatWeekdayDate(now)}</time>{summary && <> · {summary}</>}</p>
  </header>
}
