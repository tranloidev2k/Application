'use client'

import Link from 'next/link'
import { MouseEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { Application, Status } from '../../../types'
import { Monogram } from '../../../components/ui/Monogram'
import { StatusLozenge } from '../../../components/ui/StatusLozenge'
import { isInteractiveTarget } from '../../../utils/interactive'
import { NextActionCell } from './NextActionCell'
import { TimelineCell } from './TimelineCell'
import { useDisplayFields } from './displayFields'
import { NAV_FOCUS, NAV_ITEM, NAV_KEY } from '../../../components/shortcuts/navigation'

/** The DOM id of a row's title link, so focus can land there after the row's own controls change. */
export const applicationLinkId = (id: string) => `application-link-${id}`

export type RowHandlers = {
  navigate: (to: string) => void
  /** Opens the side peek. A modified click (new tab, new window) on the title keeps the link's own behaviour. */
  onOpen: (app: Application) => void
  onStatusSelect: (app: Application, status: Status) => void
  onAddNext: (app: Application) => void
  onDelete: (app: Application) => void
}

/**
 * One table row. The title is the real link (keyboard and screen readers); a plain click on it, or anywhere else on
 * the row, opens the side peek instead. Clicks on controls, menus, dialogs and text selection are ignored.
 */
export function ApplicationRow({ app, now, onOpen, onStatusSelect, onAddNext, onDelete }: { app: Application; now: Date } & RowHandlers) {
  const href = `/applications/${app.id}`
  const fields = useDisplayFields()
  const onRowClick = (event: MouseEvent<HTMLDivElement>) => {
    if (isInteractiveTarget(event.target)) return
    if (window.getSelection()?.toString()) return
    onOpen(app)
  }
  const onTitleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    onOpen(app)
  }

  return <div className="table-row" role="row" onClick={onRowClick} {...{ [NAV_ITEM]: '', [NAV_KEY]: app.id }}>
    <div className="job-cell" role="cell">
      <Monogram name={app.companyName} />
      <div className="job-copy">
        <Link id={applicationLinkId(app.id)} className="job-title" href={href} onClick={onTitleClick} {...{ [NAV_FOCUS]: '' }}>{app.jobTitle}</Link>
        <span className="job-meta">{[app.companyName, fields.location && app.location].filter(Boolean).join(' · ')}</span>
      </div>
    </div>
    <div className="status-cell" role="cell">
      <StatusLozenge status={app.status} contextLabel={app.jobTitle} onChange={status => onStatusSelect(app, status)} />
    </div>
    {fields.next && <div className="next-cell" role="cell"><NextActionCell app={app} now={now} onAdd={onAddNext} /></div>}
    {fields.timeline && <div className="timeline-cell" role="cell"><TimelineCell app={app} now={now} showUpdated={fields.updated} /></div>}
    <div className="row-actions" role="cell">
      <Link className="icon-button" href={`${href}/edit`} aria-label={`Sửa đơn ${app.jobTitle}`} title="Sửa"><Pencil size={16} aria-hidden="true" /></Link>
      <button type="button" className="icon-button delete" onClick={() => onDelete(app)} aria-label={`Xóa đơn ${app.jobTitle}`} title="Xóa"><Trash2 size={16} aria-hidden="true" /></button>
    </div>
  </div>
}
