'use client'

import { useAppData } from '../../context/AppDataContext'
import { useNavigate } from '../../hooks/useNavigate'
import { TasksPage } from './TasksPage'

export function TasksRoute() {
  const { applications, ready, updateApplication, toast } = useAppData()
  return <TasksPage applications={applications} ready={ready} navigate={useNavigate()} updateApplication={updateApplication} toast={toast} />
}
