'use client'

import { useCallback, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { Application, PersonalTask } from '../../types'
import type { ToastFn, UpdateApplicationFn } from '../../context/AppDataContext'
import { usePersonalTasks } from '../../hooks/usePersonalTasks'
import { withEventColor } from '../../utils/eventColors'
import { uid } from '../../utils/id'
import { ConfirmModal } from '../../components/ui/ConfirmModal'
import { CalendarTaskModal } from './CalendarTaskModal'
import { calendarEventKey, CalendarDeadline, CalendarEvent, PopoverAnchor } from './calendarUtils'
import { DeadlinePopover } from './DeadlinePopover'
import { DuplicateEventModal } from './DuplicateEventModal'
import { EventDetailPanel } from './EventDetailPanel'
import { RescheduleModal } from './RescheduleModal'
import { useCalendarDeadlines } from './useCalendarDeadlines'
import { useCalendarEvents } from './useCalendarEvents'
import { useCalendarMutations } from './useCalendarMutations'
import { useDuplicateEvent } from './useDuplicateEvent'

/** The open popover: an event (looked up live by key when shown) or a read-only deadline, and the element to refocus. */
type PopoverState = { anchor: PopoverAnchor; opener: HTMLElement } & (
  | { type: 'event'; event: CalendarEvent }
  | { type: 'deadline'; deadline: CalendarDeadline }
)

export const focusIfConnected = (element?: HTMLElement | null) => {
  if (element?.isConnected) element.focus({ preventScroll: true })
}
/** The default slot for a whole day: 09:00–09:45. */
const dayAtNine = (day: Date) => {
  const start = new Date(day)
  start.setHours(9, 0, 0, 0)
  return start
}

/**
 * Calendar data and every popover and dialog that acts on it, shared by the calendar and the task list: the event and
 * deadline popovers, 'Đổi giờ', 'Nhân bản', 'Thêm việc' / edit and the delete confirmation. Pages open them through the
 * returned handlers and render `overlays` once.
 */
export function useEventOverlays({ applications, now, navigate, updateApplication, toast }: {
  applications: Application[]
  now: Date
  navigate: (path: string) => void
  updateApplication: UpdateApplicationFn
  toast: ToastFn
}) {
  const [creating, setCreating] = useState<{ start: Date; end: Date } | null>(null)
  const [popover, setPopover] = useState<PopoverState | null>(null)
  const [rescheduling, setRescheduling] = useState<CalendarEvent | null>(null)
  const [duplicating, setDuplicating] = useState<CalendarEvent | null>(null)
  const [editingTask, setEditingTask] = useState<PersonalTask | null>(null)
  const [deletingTask, setDeletingTask] = useState<PersonalTask | null>(null)
  const personalTasks = usePersonalTasks(toast, true)
  const { events, byDay, byKey } = useCalendarEvents(applications, personalTasks.tasks)
  const deadlinesByDay = useCalendarDeadlines(applications)
  const { toggleTask, setManyCompleted, moveEvent, moveEvents, deleteEvents, recolorEvent } = useCalendarMutations(personalTasks, updateApplication, toast)
  const duplicateEvent = useDuplicateEvent(personalTasks, updateApplication, toast)

  const openCreate = useCallback((start: Date, end?: Date) => {
    setCreating({ start, end: end ?? new Date(start.getTime() + 45 * 60000) })
  }, [])
  const openCreateOnDay = useCallback((day: Date) => openCreate(dayAtNine(day)), [openCreate])
  const openEvent = useCallback((event: CalendarEvent, anchor: PopoverAnchor, opener: HTMLElement) => setPopover({ type: 'event', event, anchor, opener }), [])
  const openDeadline = useCallback((deadline: CalendarDeadline, anchor: PopoverAnchor, opener: HTMLElement) => setPopover({ type: 'deadline', deadline, anchor, opener }), [])
  // The open event as it is now (e.g. just ticked off), not as it was when the popover opened.
  const popoverEvent = popover?.type === 'event' ? byKey.get(calendarEventKey(popover.event)) ?? popover.event : null

  const copyText = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast(`Đã sao chép ${what}`)
    } catch {
      toast(`Không sao chép được ${what}`, { tone: 'error' })
    }
  }
  const openApplication = (applicationId?: string) => {
    setPopover(null)
    if (applicationId) navigate(`/applications/${applicationId}`)
  }

  // Closing the popover hands focus back to the element that opened it, before any dialog opens from it, so that
  // dialog in turn returns focus there.
  const closePopover = () => {
    focusIfConnected(popover?.opener)
    setPopover(null)
  }
  const fromPopover = (action: (event: CalendarEvent) => void) => () => {
    if (!popoverEvent) return
    closePopover()
    action(popoverEvent)
  }

  const overlays = <>
    {popover && popoverEvent && <EventDetailPanel
      key={calendarEventKey(popoverEvent)}
      event={popoverEvent}
      onClose={closePopover}
      onToggle={() => toggleTask(popoverEvent)}
      onCopy={(text, what) => { void copyText(text, what) }}
      onReschedule={fromPopover(setRescheduling)}
      onDuplicate={fromPopover(setDuplicating)}
      onEdit={fromPopover(event => { if (event.personal) setEditingTask(event.personal) })}
      onDelete={fromPopover(event => { if (event.personal) setDeletingTask(event.personal) })}
      onOpenDetail={() => openApplication(popoverEvent.application?.id)}
      onColor={color => recolorEvent(popoverEvent, color)}
    />}
    {popover?.type === 'deadline' && <DeadlinePopover
      key={`deadline-${popover.deadline.id}`}
      deadline={popover.deadline}
      now={now}
      anchor={popover.anchor}
      onClose={closePopover}
      onOpenDetail={() => openApplication(popover.deadline.application.id)}
    />}
    {rescheduling && <RescheduleModal event={rescheduling} onClose={() => setRescheduling(null)} onSave={start => {
      moveEvent(rescheduling, start)
      setRescheduling(null)
    }} />}
    {duplicating && <DuplicateEventModal event={duplicating} onClose={() => setDuplicating(null)} onSave={dayKeys => {
      duplicateEvent(duplicating, dayKeys)
      setDuplicating(null)
    }} />}
    {creating && <CalendarTaskModal initialDate={creating.start} initialEndDate={creating.end} onClose={() => setCreating(null)} onSave={values => {
      void personalTasks.save(withEventColor({ id: uid(), ...values, updatedAt: new Date().toISOString() }, values.color), 'Đã thêm công việc vào lịch')
      setCreating(null)
    }} />}
    {editingTask && <CalendarTaskModal editing={editingTask} initialDate={new Date(editingTask.startsAt)} initialEndDate={new Date(editingTask.endsAt)} onClose={() => setEditingTask(null)} onSave={values => {
      void personalTasks.save(withEventColor({ ...editingTask, ...values, updatedAt: new Date().toISOString() }, values.color), 'Đã cập nhật công việc')
      setEditingTask(null)
    }} />}
    {deletingTask && <ConfirmModal
      title="Xóa công việc?"
      description={`Công việc “${deletingTask.title}” sẽ bị xóa khỏi lịch.`}
      confirmLabel="Xóa công việc"
      body={<div className="confirm-warning"><AlertCircle size={22} aria-hidden="true" /><p>Thao tác này không thể hoàn tác.</p></div>}
      onClose={() => setDeletingTask(null)}
      onConfirm={() => { void personalTasks.remove(deletingTask.id); setDeletingTask(null) }}
    />}
  </>

  return { events, byDay, deadlinesByDay, openCreate, openCreateOnDay, openEvent, openDeadline, setPopover, toggleTask, setManyCompleted, moveEvent, moveEvents, deleteEvents, overlays, personalStatus: personalTasks.status, reloadPersonal: personalTasks.reload }
}
