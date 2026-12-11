'use client'

import { CalendarDays, Clock3, Copy, FileText, Link2, MapPin, Wallet } from 'lucide-react'
import { Application } from '../../../types'
import type { ToastFn } from '../../../context/AppDataContext'
import { formatDate, todayKey } from '../../../utils/date'
import { ClampText } from '../../../components/ui/ClampText'
import { buttonClass } from '../../../components/ui/Button'
import { InlineEdit, InlineEditType } from '../../../components/ui/InlineEdit'
import { appliedAtError } from '../form/applicationDraft'
import type { FieldEditor } from './fieldEditor'

/**
 * Every fact the user entered, each editable in place: click the value (or 'Thêm' when it is empty), change it, and
 * Enter or leaving the field saves it, with 'Hoàn tác' in the toast. The full form stays one click away.
 */
export function InfoPanel({ application, toast, onEdit }: { application: Application; toast: ToastFn; onEdit: FieldEditor }) {
  const facts: { icon: typeof MapPin; field: 'location' | 'appliedAt' | 'deadlineAt' | 'source' | 'salaryText'; label: string; type: InlineEditType; display?: string; validate?: (value: string) => string | undefined; max?: string; placeholder?: string }[] = [
    { icon: MapPin, field: 'location', label: 'Địa điểm', type: 'text', placeholder: 'Hà Nội, remote…' },
    {
      icon: CalendarDays, field: 'appliedAt', label: 'Ngày ứng tuyển', type: 'date', display: application.appliedAt && formatDate(application.appliedAt), max: todayKey(),
      validate: value => appliedAtError(application.status, value, todayKey()),
    },
    { icon: Clock3, field: 'deadlineAt', label: 'Hạn nộp', type: 'date', display: application.deadlineAt && formatDate(application.deadlineAt) },
    { icon: Link2, field: 'source', label: 'Nguồn', type: 'text', placeholder: 'TopCV, LinkedIn…' },
    { icon: Wallet, field: 'salaryText', label: 'Mức lương', type: 'text', placeholder: '20–25 triệu' },
  ]

  const copyCv = async () => {
    try {
      await navigator.clipboard.writeText(application.cvContent ?? '')
      toast('Đã sao chép nội dung CV')
    } catch {
      toast('Không thể sao chép. Hãy chọn và sao chép nội dung CV thủ công.', { tone: 'error' })
    }
  }

  return <section className="panel info-panel" aria-label="Thông tin đơn ứng tuyển">
    <dl className="info-grid">{facts.map(fact => <div className="info-item" key={fact.label}>
      <dt><fact.icon size={15} aria-hidden="true" />{fact.label}</dt>
      <dd><InlineEdit
        label={fact.label}
        value={fact.type === 'date' ? application[fact.field]?.slice(0, 10) : application[fact.field]}
        display={fact.display}
        type={fact.type}
        max={fact.max}
        placeholder={fact.placeholder}
        maxLength={120}
        validate={fact.validate}
        onSave={value => onEdit(fact.field, fact.label, value)}
      /></dd>
    </div>)}</dl>
    {application.description && <div className="description">
      <h3>Mô tả công việc</h3>
      <ClampText text={application.description} />
    </div>}
    {application.cvContent && <div className="description cv-content">
      <div className="description-head">
        <h3><FileText size={17} aria-hidden="true" /> Nội dung CV đã sử dụng</h3>
        <button type="button" className={buttonClass('subtle', 'sm')} onClick={() => void copyCv()}><Copy size={15} aria-hidden="true" /> Sao chép CV</button>
      </div>
      <ClampText text={application.cvContent} className="cv-box" />
    </div>}
  </section>
}
