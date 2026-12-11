'use client'

import { DragEvent, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronsLeft, ChevronsRight } from 'lucide-react'
import { Application, Status, STATUS_META, STATUSES } from '../../../types'
import { useScrollEdges } from '../../../hooks/useScrollEdges'
import type { PendingStatusChange } from '../useStatusChange'
import { boardCardLinkId, BoardCardHandlers } from './BoardCard'
import { BoardColumn, ColumnDropHandlers } from './BoardColumn'

/** Columns for applications still in play, in pipeline order. Empty ones are hidden unless a card is being dragged. */
const OPEN_COLUMNS: Status[] = ['SAVED', 'APPLIED', 'SCREENING', 'INTERVIEW']
/** Outcomes, kept together in one collapsed 'Đã kết thúc' group that opens on click or while a drag hovers it. */
const CLOSED_STATUSES: Status[] = ['OFFER', 'REJECTED', 'WITHDRAWN']
/** The id of the group's toggle, where focus lands when a card moves into the collapsed group. */
const CLOSED_TOGGLE_ID = 'board-closed-toggle'

function groupByStatus(items: Application[]) {
  const groups = Object.fromEntries(STATUSES.map(status => [status, [] as Application[]])) as Record<Status, Application[]>
  items.forEach(app => groups[app.status].push(app))
  return groups
}

/** dragleave also fires when moving between a column's own children; only a pointer that left its box counts. */
function leftElement(event: DragEvent<HTMLElement>) {
  const related = event.relatedTarget
  if (related instanceof Node) return !event.currentTarget.contains(related)
  const rect = event.currentTarget.getBoundingClientRect()
  return event.clientX < rect.left || event.clientX >= rect.right || event.clientY < rect.top || event.clientY >= rect.bottom
}

/**
 * The applications grouped into status columns. Cards move by drag and drop or by each card's status menu; both go
 * through `onMove` (useStatusChange), so the applied-date rule, the history entry and the undo toast are the same as
 * everywhere else. A drop on the card's own column does nothing. Cards keep the order of `items` (the current sort).
 * Columns with no cards are hidden (all come back while a card is dragged, so it can go anywhere), and a status filter
 * hides the other columns.
 */
export function ApplicationBoard({ items, statuses, now, navigate, onOpen, onMove, pending }: {
  items: Application[]
  /** The status filter; empty means every status. */
  statuses: Status[]
  now: Date
  navigate: (to: string) => void
  onOpen: (app: Application) => void
  onMove: (app: Application, status: Status) => void
  pending: PendingStatusChange | null
}) {
  const groups = useMemo(() => groupByStatus(items), [items])
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<Status | null>(null)
  const [closedOpen, setClosedOpen] = useState(false)
  const [closedHover, setClosedHover] = useState(false)
  const [boardRef, overflow] = useScrollEdges<HTMLDivElement>()
  // The dragged card, set synchronously in dragstart for the drag handlers; `draggingId` only drives the styling.
  const dragRef = useRef<Application | null>(null)
  const dragTimerRef = useRef(0)
  // A card moved from its status menu is re-mounted in another column; focus follows it there (or to the collapsed
  // 'Đã kết thúc' toggle).
  const focusAfterMoveRef = useRef<PendingStatusChange | null>(null)

  useEffect(() => {
    const target = focusAfterMoveRef.current
    if (!target) return
    if (items.find(app => app.id === target.applicationId)?.status !== target.status) return
    focusAfterMoveRef.current = null
    const landed = document.getElementById(boardCardLinkId(target.applicationId)) ?? document.getElementById(CLOSED_TOGGLE_ID)
    landed?.focus()
  }, [items])

  // While a card is dragged, a drop outside the columns (e.g. on the search box) must not insert its id as text.
  useEffect(() => {
    if (!draggingId) return
    const guard = (event: globalThis.DragEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('.board-column')) event.preventDefault()
    }
    document.addEventListener('drop', guard, true)
    return () => document.removeEventListener('drop', guard, true)
  }, [draggingId])

  useEffect(() => () => window.clearTimeout(dragTimerRef.current), [])

  const endDrag = () => {
    window.clearTimeout(dragTimerRef.current)
    dragRef.current = null
    setDraggingId(null)
    setDropTarget(null)
    setClosedHover(false)
  }

  const cards: BoardCardHandlers = {
    navigate,
    onOpen,
    onDragStart: app => {
      dragRef.current = app
      focusAfterMoveRef.current = null
      // Styled a tick later, so the browser's drag image is taken from the card before it fades.
      window.clearTimeout(dragTimerRef.current)
      dragTimerRef.current = window.setTimeout(() => setDraggingId(app.id), 0)
    },
    onDragEnd: endDrag,
    onMenuMove: (app, status) => {
      focusAfterMoveRef.current = { applicationId: app.id, status }
      onMove(app, status)
    },
  }

  const dropHandlers = (status: Status): ColumnDropHandlers => ({
    onDragOver: event => {
      const app = dragRef.current
      if (!app || app.status === status) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      setDropTarget(status)
    },
    onDragLeave: event => {
      if (leftElement(event)) setDropTarget(current => current === status ? null : current)
    },
    onDrop: event => {
      event.preventDefault()
      const dragged = dragRef.current
      // The source card may be re-mounted in its new column before dragend reaches it, so clean up here too.
      endDrag()
      // The latest copy, in case a sync changed the application during the drag.
      const app = dragged && (items.find(item => item.id === dragged.id) ?? dragged)
      if (app && app.status !== status) onMove(app, status)
    },
  })

  const column = (status: Status, section?: boolean) => <BoardColumn
    key={status}
    status={status}
    apps={groups[status]}
    now={now}
    dropTarget={dropTarget === status}
    draggingId={draggingId}
    ghostTitle={pending?.status === status ? items.find(app => app.id === pending.applicationId)?.jobTitle : undefined}
    section={section}
    drop={dropHandlers(status)}
    cards={cards}
  />

  const dragging = !!draggingId
  const filtered = (status: Status) => !statuses.length || statuses.includes(status)
  const shown = (status: Status) => dragging || (filtered(status) && (groups[status].length > 0 || pending?.status === status))
  const openColumns = OPEN_COLUMNS.filter(shown)
  const hiddenEmpty = OPEN_COLUMNS.filter(status => filtered(status) && !shown(status))
  const closedStatuses = CLOSED_STATUSES.filter(shown)
  const closedCount = CLOSED_STATUSES.reduce((sum, status) => sum + (filtered(status) ? groups[status].length : 0), 0)
  const closedExpanded = closedOpen || closedHover
  // Everything filtered sits in the closed group: there is nothing else to show, so it opens.
  const onlyClosed = !openColumns.length && closedStatuses.length > 0
  const expanded = closedExpanded || onlyClosed

  const toggleClosed = () => {
    setClosedOpen(open => !open)
    window.requestAnimationFrame(() => document.getElementById(CLOSED_TOGGLE_ID)?.focus())
  }

  return <section className="panel board-panel" aria-label="Bảng trạng thái">
    {hiddenEmpty.length > 0 && <p className="board-hidden-note">Đang ẩn cột trống: {hiddenEmpty.map(status => STATUS_META[status].label).join(', ')}</p>}
    <div className="board-layout">
      <div className={`board-viewport ${overflow.start ? 'overflow-start' : ''} ${overflow.end ? 'overflow-end' : ''}`}>
        <div ref={boardRef} className="board">{openColumns.map(status => column(status))}</div>
      </div>
      {closedStatuses.length > 0 && <div
        className={`board-column board-closed ${expanded ? 'expanded' : ''}`}
        onDragOver={() => { if (dragRef.current) setClosedHover(true) }}
        onDragLeave={event => { if (leftElement(event)) setClosedHover(false) }}
      >
        {expanded ? <>
          <div className="board-closed-head">
            <h2 className="board-closed-title">Đã kết thúc</h2>
            <span className="count-pill" aria-hidden="true">{closedCount}</span>
            {!onlyClosed && <button type="button" id={CLOSED_TOGGLE_ID} className="icon-button board-closed-collapse" aria-expanded={true} aria-label="Thu gọn nhóm Đã kết thúc" title="Thu gọn" onClick={toggleClosed}>
              <ChevronsRight size={16} aria-hidden="true" />
            </button>}
          </div>
          <div className="board-closed-body">{closedStatuses.map(status => column(status, true))}</div>
        </> : <button type="button" id={CLOSED_TOGGLE_ID} className="board-closed-toggle" aria-expanded={false} aria-label={`Đã kết thúc, ${closedCount} đơn. Mở rộng`} title="Nhận offer, Bị từ chối, Đã rút" onClick={toggleClosed}>
          <ChevronsLeft size={16} aria-hidden="true" />
          <span className="board-closed-label">Đã kết thúc</span>
          <span className="count-pill">{closedCount}</span>
        </button>}
      </div>}
    </div>
  </section>
}
