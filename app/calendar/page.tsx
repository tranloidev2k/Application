import { Suspense } from 'react'
import { CalendarRoute } from '../../src/features/calendar/CalendarRoute'
import { CalendarSkeleton } from '../../src/features/calendar/CalendarSkeleton'

export default function Page() {
  return <Suspense fallback={<CalendarSkeleton />}><CalendarRoute /></Suspense>
}
