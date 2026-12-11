'use client'

import { ReactNode, useId } from 'react'
import {
  ArrowRight, BriefcaseBusiness, CalendarClock, Check, Clock3, Copy, ListTodo, Palette, Pencil, RotateCcw, Sparkles, Trash2,
  Video,
} from 'lucide-react'
import { EventColor } from '../../types'
import { calendarDayDiff, formatRelativeDay, formatTime, formatWeekdayDate } from '../../utils/date'
import { eventColorClass, eventColorLabel } from '../../utils/eventColors'
import { isHttpUrl } from '../../utils/url'
import { NoteText } from '../../components/ui/NoteText'
import { SidePanel } from '../../components/ui/SidePanel'
import { StatusLozenge } from '../../components/ui/StatusLozenge'
import { calendarEventEnd, CalendarEvent, formatDuration } from './calendarUtils'
import { EventColorPicker } from './EventColorPicker'
import { InterviewRows } from './InterviewRows'
import { Button, buttonClass } from '../../components/ui/Button'

const KIND_LABEL = { interview: 'Phỏng vấn', personal: 'Việc cá nhân', task: 'Công việc' } as const

/** 'Hôm nay', 'Ngày mai', 'Còn 5 ngày', 'Trễ 3 ngày' (open tasks only), '3 ngày trước'. */
function relativeLabel(start: Date, completed: boolean, now = new Date()) {
  const diff = calendarDayDiff(start, now)
  if (Math.abs(diff) <= 1) return { text: formatRelativeDay(start, now), late: false }
  if (diff > 0) return { text: `Còn ${diff} ngày`, late: false }
  return completed ? { text: `${-diff} ngày trước`, late: false } : { text: `Trễ ${-diff} ngày`, late: true }
}

/**
 * Full details of one calendar event in a side panel, opened from the task list or a calendar chip: time with a
 * relative day, interview details, the application and its status, the whole note with its line structure, and the
 * colour. `event` is the live version, so ticking it off updates the panel in place. Footer: the main action (tick or
 * reopen, join the meeting, or copy the address), then 'Đổi giờ', 'Nhân bản' and 'Sửa' / 'Xóa' or 'Mở trang chi tiết'.
 */
export function EventDetailPanel({ event, onClose, onToggle, onCopy, onReschedule, onDuplicate, onEdit, onDelete, onOpenDetail, onColor }: {
  event: CalendarEvent
  onClose: () => void
  onToggle: () => void
  /** Copies an address (or a phone number); `what` names it in the toast. */
  onCopy: (text: string, what: string) => void
  onReschedule: () => void
  onDuplicate: () => void
  onEdit: () => void
  onDelete: () => void
  onOpenDetail: () => void
  onColor: (color: EventColor | undefined) => void
}) {
  const titleId = useId()
  const colorLabelId = useId()
  const start = new Date(event.startsAt)
  const end = calendarEventEnd(event)
  const minutes = Math.round((end.getTime() - start.getTime()) / 60000)
  const place = event.interview?.locationOrMeetingUrl?.trim()
  const completed = !!event.completedAt
  const relative = relativeLabel(start, completed)

  let main: ReactNode = null
  if (event.kind !== 'interview') {
    main = <button type="button" className={buttonClass(completed ? 'secondary' : 'primary')} onClick={onToggle}>
      {completed ? <RotateCcw size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
      {completed ? 'Mở lại' : 'Đánh dấu hoàn thành'}
    </button>
  } else if (place && isHttpUrl(place)) {
    main = <a className={buttonClass('primary')} href={place} target="_blank" rel="noopener noreferrer">
      <Video size={16} aria-hidden="true" /> Tham gia cuộc họp<span className="sr-only"> (mở trong tab mới)</span>
    </a>
  } else if (place) {
    const what = event.interview?.format === 'phone' ? 'số điện thoại' : 'địa chỉ'
    main = <Button variant="secondary" onClick={() => onCopy(place, what)}><Copy size={16} aria-hidden="true" /> Sao chép {what}</Button>
  }

  const header = <div className="event-detail-heading">
    <span className={`calendar-context-icon ${event.kind} ${eventColorClass(event.color)}`} aria-hidden="true">{event.kind === 'interview' ? <Video size={18} /> : <ListTodo size={18} />}</span>
    <div>
      <h2 id={titleId} className={completed ? 'completed' : ''}>{event.title}</h2>
      <p>{KIND_LABEL[event.kind]}{completed && <> · <span className="event-detail-done"><Check size={13} aria-hidden="true" /> Đã hoàn thành</span></>}</p>
    </div>
  </div>

  const footer = <div className="event-detail-actions">
    {main && <div className="event-detail-main">{main}</div>}
    <div className="event-detail-row">
      <Button variant="secondary" onClick={onReschedule}><CalendarClock size={16} aria-hidden="true" /> Đổi giờ</Button>
      <Button variant="secondary" onClick={onDuplicate}><Copy size={16} aria-hidden="true" /> Nhân bản</Button>
      {event.personal && <>
        <Button variant="secondary" onClick={onEdit}><Pencil size={16} aria-hidden="true" /> Sửa</Button>
        <button type="button" className={buttonClass('secondary', 'md', 'danger-hover')} onClick={onDelete}><Trash2 size={16} aria-hidden="true" /> Xóa</button>
      </>}
      {!event.personal && event.application && <Button variant="secondary" onClick={onOpenDetail}>Mở trang chi tiết <ArrowRight size={16} aria-hidden="true" /></Button>}
    </div>
  </div>

  return <SidePanel labelledBy={titleId} header={header} footer={footer} onClose={onClose} className="event-detail">
    <div className="calendar-context-details event-detail-facts">
      <p><Clock3 size={17} aria-hidden="true" /><span>
        <small>Thời gian</small>
        <strong>{formatWeekdayDate(start)} · {formatTime(start)}–{formatTime(end)}{minutes > 0 && <span className="calendar-context-duration"> · {formatDuration(minutes)}</span>}</strong>
        <em className={relative.late ? 'calendar-context-overdue' : ''}>{relative.text}</em>
      </span></p>
      {event.interview && <InterviewRows interview={event.interview} />}
      {event.application && <>
        <p><BriefcaseBusiness size={17} aria-hidden="true" /><span><small>Ứng tuyển</small><strong>{event.application.jobTitle}</strong><em>{event.application.companyName}</em></span></p>
        <p><Sparkles size={17} aria-hidden="true" /><span><small>Trạng thái</small><StatusLozenge status={event.application.status} /></span></p>
      </>}
      <div className="calendar-context-color">
        <Palette size={17} aria-hidden="true" />
        <small><span id={colorLabelId}>Màu</span><span className="event-color-current" aria-hidden="true"> · {eventColorLabel(event.color)}</span></small>
        <EventColorPicker value={event.color} onChange={onColor} labelledBy={colorLabelId} selectOnFocus={false} />
      </div>
    </div>
    <section className="event-detail-note" aria-label="Ghi chú">
      <h3>Ghi chú</h3>
      {event.note?.trim() ? <NoteText note={event.note} /> : <p className="event-detail-empty">Chưa có ghi chú.{event.personal && ' Bấm Sửa để thêm.'}</p>}
    </section>
  </SidePanel>
}
