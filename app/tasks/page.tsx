import { Suspense } from 'react'
import { TasksRoute } from '../../src/features/tasks/TasksRoute'
import { TasksSkeleton } from '../../src/features/tasks/TasksSkeleton'

export default function Page() {
  return <Suspense fallback={<TasksSkeleton />}><TasksRoute /></Suspense>
}
