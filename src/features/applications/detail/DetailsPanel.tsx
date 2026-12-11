'use client'

import Link from 'next/link'
import { ArrowUpRight, Copy, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Application, Status } from '../../../types'
import type { ToastFn } from '../../../context/AppDataContext'
import { formatDate } from '../../../utils/date'
import { isHttpUrl } from '../../../utils/url'
import { StatusLozenge } from '../../../components/ui/StatusLozenge'
import { buttonClass } from '../../../components/ui/Button'

type Field = { label: string; value: ReactNode | null }

const hostOf = (url: string) => {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

/**
 * 'Chi tiết': the facts looked up most, in one fixed place (the detail page's right column and the side peek).
 * Status is a lozenge that opens the status menu. Fields with no value are not shown as empty rows: they are listed
 * under 'Thêm thông tin', each a link to the edit form.
 */
export function DetailsPanel({ application, onStatusChange, toast, headingLevel = 2 }: {
  application: Application
  onStatusChange: (status: Status) => void
  toast: ToastFn
  headingLevel?: 2 | 3
}) {
  const { appliedAt, deadlineAt, source, location, salaryText, contactName, contactEmail, cvContent } = application
  const jobUrl = application.jobUrl?.trim()
  const editHref = `/applications/${application.id}/edit`
  const Heading = `h${headingLevel}` as const

  const copyCv = async () => {
    try {
      await navigator.clipboard.writeText(cvContent ?? '')
      toast('Đã sao chép nội dung CV')
    } catch {
      toast('Không thể sao chép. Hãy chọn và sao chép nội dung CV thủ công.', { tone: 'error' })
    }
  }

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
    {
      label: 'Link tin', value: jobUrl ? <a href={isHttpUrl(jobUrl) ? jobUrl : `https://${jobUrl}`} target="_blank" rel="noopener noreferrer">
        {hostOf(isHttpUrl(jobUrl) ? jobUrl : `https://${jobUrl}`)}<ArrowUpRight size={14} aria-hidden="true" /><span className="sr-only"> (mở trong tab mới)</span>
      </a> : null,
    },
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
