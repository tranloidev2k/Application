'use client'

import Link from 'next/link'
import { DragEvent, MouseEvent, useRef } from 'react'
import { Application, Status } from '../../../types'
import { Monogram } from '../../../components/ui/Monogram'
import { StatusLozenge } from '../../../components/ui/StatusLozenge'
import { formatAgo } from '../../../utils/date'
import { isInteractiveTarget } from '../../../utils/interactive'
import { getNextAction } from '../../../utils/nextAction'
import { NextActionSummary } from '../NextActionSummary'
import { DeadlineChip } from './DeadlineChip'
import { useDisplayFields } from '../list/displayFields'
import { NAV_FOCUS, NAV_ITEM, NAV_KEY } from '../../../components/shortcuts/navigation'

/** The DOM id of a board card's title link, so focus can follow a card that moved to another column. */
export const boardCardLinkId = (id: string) => `board-card-${id}`

export type BoardCardHandlers = {
  navigate: (to: string) => void
  /** Opens the side peek. A modified click (new tab, new window) on the title keeps the link's own behaviour. */
  onOpen: (app: Application) => void
  onDragStart: (app: Application) => void
  onDragEnd: () => void
  /** The status menu: the keyboard and touch way to move a card. */
  onMenuMove: (app: Application, status: Status) => void
}

/**
 * One application on the board. The <article> is the drag source (a native <button> face would block HTML5 drag in
 * Firefox); the title is the real link, with draggable={false} so a drag that starts on it still moves the card.
 * A click on the card or its title opens the side peek, except right after a drag or on a control.
 */
export function BoardCard({ app, now, dragging, onOpen, onDragStart, onDragEnd, onMenuMove }: { app: Application; now: Date; dragging: boolean } & BoardCardHandlers) {
  const didDragRef = useRef(false)
  const href = `/applications/${app.id}`
  const linkId = boardCardLinkId(app.id)
  const next = getNextAction(app, now)
  const fields = useDisplayFields()

  const onCardDragStart = (event: DragEvent<HTMLElement>) => {
    didDragRef.current = true
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', app.id)
    onDragStart(app)
  }
  const onCardDragEnd = () => {
    // Cleared a tick later, so a click that some browsers fire at the end of a drag is still ignored.
    window.setTimeout(() => { didDragRef.current = false }, 0)
    onDragEnd()
  }
  const onCardClick = (event: MouseEvent<HTMLElement>) => {
    if (didDragRef.current || isInteractiveTarget(event.target) || window.getSelection()?.toString()) return
    onOpen(app)
  }
  const onTitleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    if (!didDragRef.current) onOpen(app)
  }

  return <article
    className={`board-card ${dragging ? 'dragging' : ''}`}
    draggable
    aria-labelledby={linkId}
    onDragStart={onCardDragStart}
    onDragEnd={onCardDragEnd}
    onClick={onCardClick}
    {...{ [NAV_ITEM]: '', [NAV_KEY]: app.id }}
  >
    <div className="board-card-head">
      <Link id={linkId} className="board-card-title" href={href} draggable={false} onClick={onTitleClick} {...{ [NAV_FOCUS]: '' }}>{app.jobTitle}</Link>
      <StatusLozenge variant="icon" status={app.status} contextLabel={app.jobTitle} onChange={status => onMenuMove(app, status)} />
    </div>
    <div className="board-card-company">
      <Monogram name={app.companyName} />
      <span>{[app.companyName, fields.location && app.location].filter(Boolean).join(' · ')}</span>
    </div>
    {fields.next && next && <NextActionSummary next={next} now={now} />}
    {fields.timeline && app.status === 'SAVED' && app.deadlineAt && <DeadlineChip deadline={app.deadlineAt} now={now} />}
    {fields.updated && <span className="board-card-updated">Cập nhật {formatAgo(app.updatedAt, now)}</span>}
  </article>
}
