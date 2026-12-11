'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { TASK_KIND_LABEL, TASK_KINDS, TaskKind } from './taskListQuery'

/**
 * 'Loại ▾': the kind filter as one button and a small menu of checkable kinds with their counts, in place of a row of
 * chips. Kinds with nothing to show are left out unless they are selected; 'Mọi loại' clears the choice.
 */
export function KindFilterMenu({ kinds, counts, onChange }: {
  kinds: TaskKind[]
  counts: Record<TaskKind, number>
  onChange: (kinds: TaskKind[]) => void
}) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listed = TASK_KINDS.filter(kind => counts[kind] > 0 || kinds.includes(kind))

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    rootRef.current?.querySelector<HTMLElement>('[role="menuitemcheckbox"]')?.focus()
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const close = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }
  const toggle = (kind: TaskKind) => onChange(kinds.includes(kind)
    ? kinds.filter(item => item !== kind)
    : TASK_KINDS.filter(item => item === kind || kinds.includes(item)))

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]'))
    const index = items.indexOf(document.activeElement as HTMLElement)
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault()
      close()
      return
    }
    const next = event.key === 'ArrowDown' ? (index + 1) % items.length
      : event.key === 'ArrowUp' ? (index - 1 + items.length) % items.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : -1
    if (next === -1) return
    event.preventDefault()
    items[next]?.focus()
  }

  const label = kinds.length === 1 ? TASK_KIND_LABEL[kinds[0]] : kinds.length ? `${kinds.length} loại` : 'Mọi loại'

  return <div className="kind-filter" ref={rootRef}>
    <button
      ref={triggerRef}
      type="button"
      className={`select-control kind-filter-trigger ${kinds.length ? 'active' : ''}`}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? menuId : undefined}
      onClick={() => setOpen(value => !value)}
      onKeyDown={event => { if (event.key === 'ArrowDown' && !open) { event.preventDefault(); setOpen(true) } }}
    >
      <span className="select-prefix">Loại:</span>
      <span className="kind-filter-value">{label}</span>
      <ChevronDown size={15} aria-hidden="true" />
    </button>
    {open && <div id={menuId} className="menu kind-filter-menu" role="menu" aria-label="Lọc theo loại" onKeyDown={onMenuKeyDown}>
      <button type="button" role="menuitemcheckbox" aria-checked={!kinds.length} tabIndex={-1} className="menu-item" onClick={() => onChange([])}>
        <span className="kind-filter-check" aria-hidden="true">{!kinds.length && <Check size={14} />}</span>
        <span className="menu-item-label">Mọi loại</span>
      </button>
      <div className="menu-separator" role="separator" />
      {listed.map(kind => <button key={kind} type="button" role="menuitemcheckbox" aria-checked={kinds.includes(kind)} tabIndex={-1} className={`menu-item task-kind-chip ${kind}`} onClick={() => toggle(kind)}>
        <span className="kind-filter-check" aria-hidden="true">{kinds.includes(kind) && <Check size={14} />}</span>
        <span className="calendar-legend-dot" aria-hidden="true" />
        <span className="menu-item-label">{TASK_KIND_LABEL[kind]}</span>
        <span className="count-pill">{counts[kind]}</span>
      </button>)}
    </div>}
  </div>
}
