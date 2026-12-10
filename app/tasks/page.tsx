import { Suspense } from 'react'
import { TasksRoute } from '../../src/features/tasks/TasksRoute'

export default function Page() {
  return <Suspense fallback={<div className="page tasks-page" />}><TasksRoute /></Suspense>
}
