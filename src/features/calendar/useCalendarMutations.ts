'use client'

import { useCallback, useEffect, useRef } from 'react'
import type { ToastFn, ToastOptions, UpdateApplicationFn } from '../../context/AppDataContext'
import type { usePersonalTasks } from '../../hooks/usePersonalTasks'
import { EventColor, PersonalTask } from '../../types'
import { EVENT_COLOR_LABEL, withEventColor } from '../../utils/eventColors'
import { uid } from '../../utils/id'
import { completeJobTask, undoCompleteJobTask } from '../../utils/tasks'
import { CalendarEvent } from './calendarUtils'

type PersonalTasksApi = ReturnType<typeof usePersonalTasks>
type MoveEventFn = (event: CalendarEvent, target: Date, undoing?: boolean) => void
type MoveManyFn = (moves: { event: CalendarEvent; target: Date }[], undoing?: boolean) => void
/** `undo` marks the call as the undo of a tick, carrying the history entry that tick added (application tasks). */
type SetCompletedFn = (event: CalendarEvent, completed: boolean, undo?: { activityId?: string }) => void
type RecolorEventFn = (event: CalendarEvent, color: EventColor | undefined, undoing?: boolean) => void

/**
 * Calendar writes: tick a task done (or reopen it), move any event to a new start, keeping its duration, and change an
 * event's colour. A move's toast offers 'Hoàn tác', which moves the event back to its original start through the latest
 * `moveEvent` (a ref, so a toast clicked after other changes never runs a stale closure); a colour change's undo
 * restores the previous colour the same way. Personal tasks are read back from the current list, so a popover or toast
 * holding an older copy never overwrites a newer change.
 */
export function useCalendarMutations(personalTasks: PersonalTasksApi, updateApplication: UpdateApplicationFn, toast: ToastFn) {
  const { save, addMany, tasks } = personalTasks
  const tasksRef = useRef(tasks)
  useEffect(() => { tasksRef.current = tasks }, [tasks])

  // Ticking off offers 'Hoàn tác', which puts the task back as it was; reopening a task is its own undo and offers none.
  // Application tasks log TASK_COMPLETED like the detail page and the dashboard, and the undo drops that same entry.
  const setCompletedRef = useRef<SetCompletedFn | null>(null)
  const setTaskCompleted = useCallback<SetCompletedFn>((event, completed, undo) => {
    // A fresh id per tick, so ticking, reopening and ticking again never logs two entries with the same id.
    const activityId = completed && !undo ? uid() : undo?.activityId
    const toastOptions: ToastOptions | undefined = completed && !undo ? {
      actionLabel: 'Hoàn tác',
      onAction: () => setCompletedRef.current?.(event, false, { activityId }),
    } : undefined
    const message = undo ? 'Đã hoàn tác' : completed ? 'Đã hoàn thành công việc' : 'Đã mở lại công việc'
    if (event.personal) {
      const personal = tasksRef.current.find(item => item.id === event.id) ?? event.personal
      void save({ ...personal, completedAt: completed ? new Date().toISOString() : undefined, updatedAt: new Date().toISOString() }, message, toastOptions)
      return
    }
    const application = event.application
    if (!application) return
    updateApplication(application.id, current => {
      const next = completed && activityId
        ? completeJobTask(current, event.id, new Date().toISOString(), activityId)
        : undo && activityId ? undoCompleteJobTask(current, event.id, activityId) : current
      return {
        ...next,
        updatedAt: new Date().toISOString(),
        tasks: completed ? next.tasks : next.tasks.map(task => task.id === event.id ? { ...task, completedAt: undefined } : task),
      }
    })
    toast(message, toastOptions)
  }, [save, toast, updateApplication])
  useEffect(() => { setCompletedRef.current = setTaskCompleted }, [setTaskCompleted])

  const toggleTask = useCallback((event: CalendarEvent) => {
    const personal = event.personal ? tasksRef.current.find(item => item.id === event.id) ?? event.personal : undefined
    const done = personal ? !!personal.completedAt : !!event.task?.completedAt
    setTaskCompleted(event, !done)
  }, [setTaskCompleted])

  const moveRef = useRef<MoveEventFn | null>(null)
  const moveEvent = useCallback<MoveEventFn>((event, target, undoing = false) => {
    const originalStart = new Date(event.startsAt)
    const application = event.application
    // The undo moves this same snapshot back to where it started; undoing an undo is not offered.
    const toastOptions: ToastOptions | undefined = undoing ? undefined : {
      actionLabel: 'Hoàn tác',
      onAction: () => moveRef.current?.(event, new Date(event.startsAt), true),
    }
    const message = (moved: string) => undoing ? 'Đã hoàn tác chuyển lịch' : moved
    if (event.personal) {
      const personal = tasksRef.current.find(item => item.id === event.id) ?? event.personal
      const duration = new Date(event.personal.endsAt).getTime() - originalStart.getTime()
      void save({ ...personal, startsAt: target.toISOString(), endsAt: new Date(target.getTime() + duration).toISOString(), updatedAt: new Date().toISOString() }, message('Đã chuyển lịch công việc'), toastOptions)
      return
    }
    if (!application) return
    if (event.kind === 'task') {
      const duration = event.endsAt ? new Date(event.endsAt).getTime() - originalStart.getTime() : 45 * 60000
      updateApplication(application.id, application => ({
        ...application,
        updatedAt: new Date().toISOString(),
        tasks: application.tasks.map(task => task.id === event.id ? { ...task, dueAt: target.toISOString(), endsAt: new Date(target.getTime() + duration).toISOString() } : task),
      }))
    } else {
      const duration = event.endsAt ? new Date(event.endsAt).getTime() - originalStart.getTime() : 60 * 60000
      updateApplication(application.id, application => ({
        ...application,
        updatedAt: new Date().toISOString(),
        interviews: application.interviews.map(interview => interview.id === event.id ? {
          ...interview,
          startsAt: target.toISOString(),
          endsAt: new Date(target.getTime() + duration).toISOString(),
        } : interview),
      }))
    }
    toast(message(event.kind === 'task' ? 'Đã chuyển lịch công việc' : 'Đã chuyển lịch phỏng vấn'), toastOptions)
  }, [save, toast, updateApplication])
  useEffect(() => { moveRef.current = moveEvent }, [moveEvent])

  // Application tasks and interviews keep their colour in the application JSON; personal tasks in their own row.
  const recolorRef = useRef<RecolorEventFn | null>(null)
  const recolorEvent = useCallback<RecolorEventFn>((event, color, undoing = false) => {
    const personal = event.personal ? tasksRef.current.find(item => item.id === event.id) ?? event.personal : undefined
    // `event` is the live version when the popover calls this; the undo passes that same snapshot, so it never skips.
    const previous = personal ? personal.color : event.color
    if (!undoing && previous === color) return
    const toastOptions: ToastOptions | undefined = undoing ? undefined : {
      actionLabel: 'Hoàn tác',
      onAction: () => recolorRef.current?.(event, previous, true),
    }
    const message = undoing ? 'Đã hoàn tác đổi màu' : color ? `Đã đổi màu thành ${EVENT_COLOR_LABEL[color]}` : 'Đã đặt lại màu mặc định'
    if (personal) {
      void save({ ...withEventColor(personal, color), updatedAt: new Date().toISOString() }, message, toastOptions)
      return
    }
    const application = event.application
    if (!application) return
    updateApplication(application.id, application => event.kind === 'task'
      ? { ...application, updatedAt: new Date().toISOString(), tasks: application.tasks.map(task => task.id === event.id ? withEventColor(task, color) : task) }
      : { ...application, updatedAt: new Date().toISOString(), interviews: application.interviews.map(interview => interview.id === event.id ? withEventColor(interview, color) : interview) })
    toast(message, toastOptions)
  }, [save, toast, updateApplication])
  useEffect(() => { recolorRef.current = recolorEvent }, [recolorEvent])

  // Several moves at once ('Dời tất cả sang hôm nay'): one save per application, one request for personal tasks and
  // one toast whose undo moves every event back to where it was.
  const moveManyRef = useRef<MoveManyFn | null>(null)
  const moveEvents = useCallback<MoveManyFn>((moves, undoing = false) => {
    if (!moves.length) return
    const message = undoing ? 'Đã hoàn tác chuyển lịch' : `Đã chuyển ${moves.length} việc`
    const toastOptions: ToastOptions | undefined = undoing ? undefined : {
      actionLabel: 'Hoàn tác',
      onAction: () => moveManyRef.current?.(moves.map(({ event }) => ({ event, target: new Date(event.startsAt) })), true),
    }
    const shifted = (startsAt: string, endsAt: string | undefined, target: Date, fallbackMinutes: number) => {
      const duration = endsAt ? new Date(endsAt).getTime() - new Date(startsAt).getTime() : fallbackMinutes * 60000
      return { startsAt: target.toISOString(), endsAt: new Date(target.getTime() + duration).toISOString() }
    }
    const byApplication = new Map<string, Map<string, Date>>()
    const personal: PersonalTask[] = []
    for (const { event, target } of moves) {
      if (event.personal) {
        const current = tasksRef.current.find(item => item.id === event.id) ?? event.personal
        personal.push({ ...current, ...shifted(event.startsAt, event.personal.endsAt, target, 45), updatedAt: new Date().toISOString() })
      } else if (event.application && event.kind === 'task') {
        const targets = byApplication.get(event.application.id) ?? new Map<string, Date>()
        targets.set(event.id, target)
        byApplication.set(event.application.id, targets)
      }
    }
    byApplication.forEach((targets, applicationId) => updateApplication(applicationId, application => ({
      ...application,
      updatedAt: new Date().toISOString(),
      tasks: application.tasks.map(task => {
        const target = targets.get(task.id)
        if (!target || !task.dueAt) return task
        const { startsAt, endsAt } = shifted(task.dueAt, task.endsAt, target, 45)
        return { ...task, dueAt: startsAt, endsAt }
      }),
    })))
    if (personal.length) void addMany(personal, message, toastOptions)
    else toast(message, toastOptions)
  }, [addMany, toast, updateApplication])
  useEffect(() => { moveManyRef.current = moveEvents }, [moveEvents])

  return { toggleTask, setTaskCompleted, moveEvent, moveEvents, recolorEvent }
}
