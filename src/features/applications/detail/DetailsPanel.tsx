'use client'

import Link from 'next/link'
import { ArrowUpRight, Copy, Plus } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Application, Status } from '../../../types'
import type { ToastFn } from '../../../context/AppDataContext'
import { formatDate } from '../../../utils/date'
import { isHttpUrl } from '../../../utils/url'
import { StatusLozenge } from '../../../components/ui/StatusLozenge'
import { buttonClass } from '../../../components/ui/Button'
import { InlineEdit, InlineEditType } from '../../../components/ui/InlineEdit'
import { todayKey } from '../../../utils/date'
import { appliedAtError, contactEmailError } from '../form/applicationDraft'
import type { FieldEditor, InlineField } from './fieldEditor'

type Field = { label: string; value: ReactNode | null }

/** A fact that can be edited in place when the panel is given `onEdit`. */
type EditableFact = {
  field: Exclude<InlineField, 'notes'>
  label: string
  type: InlineEditType
  display?: string
  placeholder?: string
  maxLength?: number
  max?: string
  validate?: (value: string) => string | undefined
}

const hostOf = (url: string) => {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

/**
 * 'Chi tiết': the facts looked up most, in one fixed place (the detail page's right column and the side peek).
 * Status is a lozenge that opens the status menu. Fields with no value are not shown as empty rows: they are listed
 * under 'Thêm thông tin'. With `onEdit` (the detail page) each fact edits in place: click the value, Enter or leaving
 * the field saves; an empty fact picked from 'Thêm thông tin' opens as a row already editing. Without it (the peek),
 * the missing facts link to the edit form.
 */
export function DetailsPanel({ application, onStatusChange, toast, onEdit, headingLevel = 2 }: {
  application: Application
  onStatusChange: (status: Status) => void
  toast: ToastFn
  onEdit?: FieldEditor
  headingLevel?: 2 | 3
}) {
  if (onEdit) return <EditableDetails application={application} onStatusChange={onStatusChange} toast={toast} onEdit={onEdit} headingLevel={headingLevel} />

  const { appliedAt, deadlineAt, source, location, salaryText, contactName, contactEmail, cvContent } = application
  const jobUrl = application.jobUrl?.trim()
  const editHref = `/applications/${application.id}/edit`
  const Heading = `h${headingLevel}` as const

  const copyCv = () => copyCvContent(cvContent, toast)

  const fields: Field[] = [
    { label: 'Ngày ứng tuyển', value: appliedAt ? formatDate(appliedAt) : null },
    { label: 'Hạn nộp', value: deadlineAt ? formatDate(deadlineAt) : null },
    { label: 'Nguồn', value: source?.trim() || null },
    { label: 'Địa điểm', value: location?.trim() || null },
    { label: 'Mức lương', value: salaryText?.trim() || null },
    {
      label: 'Liên hệ', value: contactName?.trim() || contactEmail?.trim() ? <span className="details-contact">
        {contactName?.trim() && <span>{contactName}</span>}
        {contactEmail?.trim() && <a href={`mailto:${contactEmail}`}>{contactEmail}</a>}
      </span> : null,
    },
    { label: 'Link tin', value: jobUrl ? jobLink(jobUrl) : null },
    {
      label: 'CV đã dùng', value: cvContent?.trim()
        ? <button type="button" className={buttonClass('subtle', 'sm', 'details-copy')} onClick={() => void copyCv()}><Copy size={14} aria-hidden="true" /> Sao chép</button>
        : null,
    },
  ]
  const filled = fields.filter(field => field.value !== null)
  const missing = fields.filter(field => field.value === null)

  return <section className="panel details-panel" aria-labelledby={`details-${application.id}`}>
    <Heading id={`details-${application.id}`} className="details-title">Chi tiết</Heading>
    <dl className="details-list">
      <div className="details-row">
        <dt>Trạng thái</dt>
        <dd><StatusLozenge status={application.status} contextLabel={application.jobTitle} onChange={onStatusChange} /></dd>
      </div>
      {filled.map(field => <div className="details-row" key={field.label}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}
    </dl>
    {missing.length > 0 && <details className="details-more">
      <summary>Thêm thông tin <span className="count-pill">{missing.length}</span></summary>
      <ul>
        {missing.map(field => <li key={field.label}>
          <Link href={editHref}><Plus size={14} aria-hidden="true" />{field.label}</Link>
        </li>)}
      </ul>
    </details>}
  </section>
}

async function copyCvContent(cvContent: string | undefined, toast: ToastFn) {
  try {
    await navigator.clipboard.writeText(cvContent ?? '')
    toast('Đã sao chép nội dung CV')
  } catch {
    toast('Không thể sao chép. Hãy chọn và sao chép nội dung CV thủ công.', { tone: 'error' })
  }
}

const jobLink = (jobUrl: string) => {
  const url = isHttpUrl(jobUrl) ? jobUrl : `https://${jobUrl}`
  return <a href={url} target="_blank" rel="noopener noreferrer">
    {hostOf(url)}<ArrowUpRight size={14} aria-hidden="true" /><span className="sr-only"> (mở trong tab mới)</span>
  </a>
}

/** The detail page's 'Chi tiết': the same rows, each fact edited in place. */
function EditableDetails({ application, onStatusChange, toast, onEdit, headingLevel }: {
  application: Application
  onStatusChange: (status: Status) => void
  toast: ToastFn
  onEdit: FieldEditor
  headingLevel: 2 | 3
}) {
  // Facts picked from 'Thêm thông tin' this visit: shown as rows (opened for editing) even while still empty.
  const [adding, setAdding] = useState<InlineField[]>([])
  const { appliedAt, deadlineAt, contactEmail, cvContent } = application
  const jobUrl = application.jobUrl?.trim()
  const Heading = `h${headingLevel}` as const

  const facts: EditableFact[] = [
    {
      field: 'appliedAt', label: 'Ngày ứng tuyển', type: 'date', display: appliedAt ? formatDate(appliedAt) : undefined, max: todayKey(),
      validate: value => appliedAtError(application.status, value, todayKey()),
    },
    { field: 'deadlineAt', label: 'Hạn nộp', type: 'date', display: deadlineAt ? formatDate(deadlineAt) : undefined },
    { field: 'source', label: 'Nguồn', type: 'text', placeholder: 'TopCV, LinkedIn…' },
    { field: 'location', label: 'Địa điểm', type: 'text', placeholder: 'Hà Nội, remote…' },
    { field: 'salaryText', label: 'Mức lương', type: 'text', placeholder: '20–25 triệu' },
    { field: 'contactName', label: 'Người liên hệ', type: 'text', placeholder: 'Tên nhà tuyển dụng' },
    { field: 'contactEmail', label: 'Email liên hệ', type: 'email', placeholder: 'ten@congty.com', maxLength: 160, validate: contactEmailError },
  ]
  const valueOf = (fact: EditableFact) => {
    const value = application[fact.field]?.trim()
    return fact.type === 'date' ? value?.slice(0, 10) : value
  }
  const shown = facts.filter(fact => valueOf(fact) || adding.includes(fact.field))
  const missing = facts.filter(fact => !shown.includes(fact))
  const editHref = `/applications/${application.id}/edit`

  return <section className="panel details-panel" aria-labelledby={`details-${application.id}`}>
    <Heading id={`details-${application.id}`} className="details-title">Chi tiết</Heading>
    <dl className="details-list">
      <div className="details-row">
        <dt>Trạng thái</dt>
        <dd><StatusLozenge status={application.status} contextLabel={application.jobTitle} onChange={onStatusChange} /></dd>
      </div>
      {shown.map(fact => <div className="details-row" key={fact.field}>
        <dt>{fact.label}</dt>
        <dd>
          <InlineEdit
            label={fact.label}
            value={valueOf(fact)}
            display={fact.display}
            type={fact.type}
            max={fact.max}
            placeholder={fact.placeholder}
            maxLength={fact.maxLength ?? 120}
            validate={fact.validate}
            autoEdit={adding.includes(fact.field) && !valueOf(fact)}
            onSave={value => onEdit(fact.field, fact.label, value)}
          />
          {fact.field === 'contactEmail' && contactEmail?.trim() && <a className="details-mail" href={`mailto:${contactEmail}`}>Gửi email</a>}
        </dd>
      </div>)}
      {jobUrl && <div className="details-row"><dt>Link tin</dt><dd>{jobLink(jobUrl)}</dd></div>}
      {cvContent?.trim() && <div className="details-row"><dt>CV đã dùng</dt><dd>
        <button type="button" className={buttonClass('subtle', 'sm', 'details-copy')} onClick={() => void copyCvContent(cvContent, toast)}><Copy size={14} aria-hidden="true" /> Sao chép</button>
      </dd></div>}
    </dl>
    {(missing.length > 0 || !jobUrl || !cvContent?.trim()) && <details className="details-more">
      <summary>Thêm thông tin <span className="count-pill">{missing.length + (jobUrl ? 0 : 1) + (cvContent?.trim() ? 0 : 1)}</span></summary>
      <ul>
        {missing.map(fact => <li key={fact.field}>
          <button type="button" onClick={() => setAdding(current => [...current, fact.field])}><Plus size={14} aria-hidden="true" />{fact.label}</button>
        </li>)}
        {!jobUrl && <li><Link href={editHref}><Plus size={14} aria-hidden="true" />Link tin</Link></li>}
        {!cvContent?.trim() && <li><Link href={editHref}><Plus size={14} aria-hidden="true" />CV đã dùng</Link></li>}
      </ul>
    </details>}
  </section>
}
