'use client'

import Link from 'next/link'
import { useCallback, useId } from 'react'
import { ArrowUpRight, Pencil } from 'lucide-react'
import { Application, Status } from '../../../types'
import type { ToastFn, UpdateApplicationFn } from '../../../context/AppDataContext'
import { SidePanel } from '../../../components/ui/SidePanel'
import { Monogram } from '../../../components/ui/Monogram'
import { buttonClass } from '../../../components/ui/Button'
import { ApplicationUpdate, completeTaskWithUndo } from '../detail/detailActions'
import { DetailsPanel } from '../detail/DetailsPanel'
import { NextStepCard } from '../detail/NextStepCard'

/**
 * A quick look at one application from the list or the board, without leaving the page: the next steps and the
 * 'Chi tiết' facts, with links to the full page and the edit form. Built on SidePanel (Escape, the scrim and the close
 * button close it, and focus returns to the row or card that opened it).
 */
export function ApplicationPeek({ application, now, updateApplication, toast, onStatusChange, onAddTask, onClose }: {
  application: Application
  now: Date
  updateApplication: UpdateApplicationFn
  toast: ToastFn
  onStatusChange: (status: Status) => void
  onAddTask: (initialTitle?: string) => void
  onClose: () => void
}) {
  const titleId = useId()
  const { id } = application
  const href = `/applications/${id}`
  const update = useCallback<ApplicationUpdate>(updater => updateApplication(id, updater), [updateApplication, id])

  return <SidePanel
    labelledBy={titleId}
    className="application-peek"
    onClose={onClose}
    header={<div className="peek-head">
      <Monogram name={application.companyName} />
      <div className="peek-head-copy">
        <h2 id={titleId} className="peek-title">{application.jobTitle}</h2>
        <p className="peek-company">{[application.companyName, application.location].filter(Boolean).join(' · ')}</p>
      </div>
    </div>}
    footer={<div className="peek-actions">
      <Link className={buttonClass('primary', 'sm')} href={href}><ArrowUpRight size={16} aria-hidden="true" />Mở trang đầy đủ</Link>
      <Link className={buttonClass('secondary', 'sm')} href={`${href}/edit`}><Pencil size={16} aria-hidden="true" />Sửa</Link>
    </div>}
  >
    <div className="peek-body">
      <NextStepCard
        application={application}
        now={now}
        onCompleteTask={task => completeTaskWithUndo(update, toast, task)}
        onMarkApplied={() => onStatusChange('APPLIED')}
        onAddTask={onAddTask}
      />
      <DetailsPanel application={application} onStatusChange={onStatusChange} toast={toast} headingLevel={3} />
    </div>
  </SidePanel>
}
