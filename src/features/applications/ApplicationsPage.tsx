'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Application, JobTask } from '../../types'
import type { SyncState, ToastFn, UpdateApplicationFn } from '../../context/AppDataContext'
import { useDelayElapsed } from '../../hooks/useDelayElapsed'
import { useNow } from '../../hooks/useNow'
import { PageHeader } from '../../components/layout/PageHeader'
import { ConfirmModal } from '../../components/ui/ConfirmModal'
import { BoardSkeleton } from './board/BoardSkeleton'
import { BoardView } from './board/BoardView'
import { applicationLinkId } from './list/ApplicationRow'
import { FilterBar } from './list/FilterBar'
import { ListSkeleton } from './list/ListSkeleton'
import { ListView } from './list/ListView'
import { OnboardingEmpty } from './list/OnboardingEmpty'
import { useApplicationsQuery } from './list/useApplicationsQuery'
import { useApplicationsView } from './list/useApplicationsView'
import { DisplayMenu } from './list/DisplayMenu'
import { DisplayFieldsContext, useStoredDisplayFields } from './list/displayFields'
import { SavedViewsMenu } from './list/SavedViewsMenu'
import { APPLY_VIEW_EVENT } from './list/savedViews'
import { parseView } from './list/useApplicationsView'
import { useShortcut } from '../../components/shortcuts/useShortcut'
import { TaskModal } from './modals/TaskModal'
import { softDeleteApplication } from './softDeleteApplication'
import { useStatusChange } from './useStatusChange'

/** A ref that always holds the latest value, for listeners registered once. */
function useLatest<T>(value: T) {
  const ref = useRef(value)
  useEffect(() => { ref.current = value })
  return ref
}

/** Longest the skeleton waits for the first sync of an empty cache before showing the first-run state. */
const SKELETON_CAP_MS = 5000

export function ApplicationsPage({ applications, navigate, updateApplication, toast, syncState, ready }: {
  applications: Application[]
  navigate: (to: string) => void
  updateApplication: UpdateApplicationFn
  toast: ToastFn
  syncState: SyncState
  ready: boolean
}) {
  const nowMs = useNow()
  const now = useMemo(() => new Date(nowMs), [nowMs])
  const skeletonCapped = useDelayElapsed(SKELETON_CAP_MS)
  const hasLive = useMemo(() => applications.some(app => !app.deletedAt), [applications])
  // Relative dates need the client clock (`nowMs` is 0 during SSR and hydration).
  const loading = !ready || !nowMs || (!hasLive && syncState === 'connecting' && !skeletonCapped)
  const [view, setView] = useApplicationsView()
  const board = view === 'board'
  const list = useApplicationsQuery(applications, loading, view)
  const { requestStatusChange, statusModal, pendingChange } = useStatusChange(updateApplication, toast)
  const [deleteTarget, setDeleteTarget] = useState<Application | null>(null)
  const [taskTarget, setTaskTarget] = useState<Application | null>(null)
  const [fields, setFields] = useStoredDisplayFields()

  /** Opens a saved view: its layout (list when it names none), filters, sort and grouping. */
  const applyView = (params: string) => {
    const next = new URLSearchParams(params)
    setView(parseView(next.get('view')) ?? 'list')
    list.applyParams(next)
  }
  // A pinned view picked in the sidebar while this page is already open.
  const applyViewRef = useLatest(applyView)
  useEffect(() => {
    const onApply = (event: Event) => applyViewRef.current((event as CustomEvent<string>).detail)
    window.addEventListener(APPLY_VIEW_EVENT, onApply)
    return () => window.removeEventListener(APPLY_VIEW_EVENT, onApply)
  }, [applyViewRef])
  useShortcut('create', () => { navigate('/applications/new') })

  const interviewCount = list.live.filter(app => app.status === 'INTERVIEW').length
  const offerCount = list.live.filter(app => app.status === 'OFFER').length
  const subtitle = !loading && list.live.length ? `${list.live.length} đơn · ${interviewCount} đang phỏng vấn · ${offerCount} offer` : undefined

  const addTask = (task: JobTask) => {
    if (!taskTarget) return
    const { id } = taskTarget
    const updatedAt = new Date().toISOString()
    updateApplication(id, app => ({ ...app, tasks: [task, ...app.tasks], updatedAt }))
    setTaskTarget(null)
    toast('Đã thêm việc cần làm')
    // The '+ Thêm bước tiếp theo' button that opened the dialog is replaced by the new task, so focus the row's title.
    window.requestAnimationFrame(() => document.getElementById(applicationLinkId(id))?.focus())
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    softDeleteApplication(deleteTarget.id, updateApplication, toast)
    setDeleteTarget(null)
  }

  return <div className={`page applications-page ${board ? 'board-mode' : ''}`}>
    <PageHeader title="Đơn ứng tuyển" subtitle={subtitle} />
    {loading ? board ? <BoardSkeleton /> : <ListSkeleton /> : !list.live.length ? <OnboardingEmpty /> : <DisplayFieldsContext value={fields}>
      <FilterBar query={list.query} onQuery={list.setQuery} source={list.source} sources={list.sources} onSource={list.setSource}>
        <SavedViewsMenu params={list.viewParams} onApply={savedView => applyView(savedView.params)} toast={toast} />
        <DisplayMenu view={view} onView={setView} sort={list.sort} onSort={list.setSort} group={list.group} onGroup={list.setGroup} fields={fields} onFields={setFields} />
      </FilterBar>
      {board
        ? <BoardView list={list} now={now} navigate={navigate} onMove={requestStatusChange} pending={pendingChange} />
        : <ListView list={list} now={now} navigate={navigate} onStatusSelect={requestStatusChange} onAddNext={setTaskTarget} onDelete={setDeleteTarget} />}
    </DisplayFieldsContext>}
    {statusModal}
    {taskTarget && <TaskModal description={`${taskTarget.jobTitle} · ${taskTarget.companyName}`} onClose={() => setTaskTarget(null)} onSave={addTask} />}
    {deleteTarget && <ConfirmModal
      title="Xóa đơn ứng tuyển?"
      description={`Đơn “${deleteTarget.jobTitle}” tại ${deleteTarget.companyName} sẽ không còn xuất hiện trong danh sách và dashboard.`}
      onClose={() => setDeleteTarget(null)}
      onConfirm={confirmDelete}
    />}
  </div>
}
