'use client'

import { DragEvent } from 'react'
import { Application, Status, STATUS_META } from '../../../types'
import { BoardCard, BoardCardHandlers } from './BoardCard'

export type ColumnDropHandlers = {
  onDragOver: (event: DragEvent<HTMLElement>) => void
  onDragLeave: (event: DragEvent<HTMLElement>) => void
  onDrop: (event: DragEvent<HTMLElement>) => void
}

/**
 * One status column: a header (dot, label, count) and a vertically scrolling list of cards. With `section`, the same
 * content is a stacked part of the 'Đã kết thúc' group instead of a column of its own.
 */
export function BoardColumn({ status, apps, now, dropTarget, draggingId, ghostTitle, section, drop, cards }: {
  status: Status
  apps: Application[]
  now: Date
  dropTarget: boolean
  draggingId: string | null
  /** The title of a card waiting on the applied-date dialog to land here. */
  ghostTitle?: string
  section?: boolean
  drop: ColumnDropHandlers
  cards: BoardCardHandlers
}) {
  const { label, tone } = STATUS_META[status]
  const count = apps.length
  const className = [section ? 'board-section' : 'board-column', dropTarget && 'drop-target'].filter(Boolean).join(' ')
  const Heading = section ? 'h3' : 'h2'

  return <div className={className} {...drop}>
    <div className="board-column-head">
      <span className={`status-dot ${tone}`} aria-hidden="true" />
      <Heading className="board-column-title">{label}</Heading>
      <span className="count-pill" aria-hidden="true">{count}</span>
    </div>
    <div className="board-column-body">
      <ul className="board-list" aria-label={`${label}, ${count} đơn`}>
        {ghostTitle && <li className="board-ghost" aria-hidden="true">{ghostTitle}</li>}
        {apps.map(app => <li key={app.id}><BoardCard app={app} now={now} dragging={app.id === draggingId} {...cards} /></li>)}
      </ul>
      {!count && !ghostTitle && <p className="board-empty">Kéo đơn vào đây</p>}
    </div>
  </div>
}
