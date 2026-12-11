import { Application } from '../../../types'
import { calendarDayDiff } from '../../../utils/date'
import { isActiveApplication } from '../../../utils/status'
import { addCalendarDays, startOfCalendarWeek } from '../../calendar/calendarUtils'
import { FOLLOW_UP_AFTER_DAYS } from '../../dashboard/dashboardData'

/** The questions asked most often, one click each. They combine with search, source and status. */
export type QuickFilter = 'active' | 'interview-week' | 'follow-up' | 'deadline-soon'

const DAY_MS = 864e5
/** 'Sắp hết hạn nộp': saved, not yet sent, with a deadline from today to this many days ahead. */
export const DEADLINE_SOON_DAYS = 7

export const QUICK_FILTERS: { value: QuickFilter; label: string; hint: string }[] = [
  { value: 'active', label: 'Đang hoạt động', hint: 'Đơn chưa có kết quả cuối' },
  { value: 'interview-week', label: 'Có phỏng vấn tuần này', hint: 'Có buổi phỏng vấn trong tuần này (CN đến T7)' },
  { value: 'follow-up', label: 'Cần follow-up', hint: `Đã ứng tuyển, chưa có cập nhật sau ${FOLLOW_UP_AFTER_DAYS} ngày` },
  { value: 'deadline-soon', label: 'Sắp hết hạn nộp', hint: `Chưa nộp, hạn nộp trong ${DEADLINE_SOON_DAYS} ngày tới` },
]

export const parseQuickFilter = (value: string | null): QuickFilter | '' =>
  QUICK_FILTERS.some(filter => filter.value === value) ? value as QuickFilter : ''

export function quickFilterTest(filter: QuickFilter, now: Date): (app: Application) => boolean {
  switch (filter) {
    case 'active': return isActiveApplication
    case 'interview-week': {
      const start = startOfCalendarWeek(now).getTime()
      const end = addCalendarDays(startOfCalendarWeek(now), 7).getTime()
      return app => app.interviews.some(interview => {
        if (interview.cancelledAt) return false
        const at = new Date(interview.startsAt).getTime()
        return at >= start && at < end
      })
    }
    case 'follow-up': return app => app.status === 'APPLIED' && now.getTime() - new Date(app.updatedAt).getTime() > FOLLOW_UP_AFTER_DAYS * DAY_MS
    case 'deadline-soon': return app => {
      if (app.status !== 'SAVED' || !app.deadlineAt) return false
      const days = calendarDayDiff(app.deadlineAt.slice(0, 10), now)
      return days >= 0 && days <= DEADLINE_SOON_DAYS
    }
  }
}
