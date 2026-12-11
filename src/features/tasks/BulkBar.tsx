'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { CalendarClock, Check, ChevronDown, RotateCcw, Trash2, X } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Kbd } from '../../components/ui/Kbd'
import { calendarDateKey } from '../../utils/date'

/** Where 'Dời ngày' can send the selection: a day (each task keeps its own time; an undated one gets 09:00). */
const dayFrom = (now: Date, days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
/** The coming Monday: the start of next week as people here count weeks (a week later when today is Monday). */
const nextMonday = (now: Date) => dayFrom(now, ((8 - now.getDay()) % 7) || 7)

/**
 * The bar that appears while rows are selected: how many, then the actions that make sense for all of them at once
 * ('Đánh dấu xong' or, when every selected task is done, 'Mở lại'; 'Dời ngày'; 'Xóa'), and a way out (Esc).
 * Every action offers 'Hoàn tác' in its toast, so none of them asks for confirmation.
 */
export function BulkBar({ count, allDone, now, onComplete, onReopen, onMove, onDelete, onClear }: {
  count: number
  allDone: boolean
  now: Date
  onComplete: () => void
  onReopen: () => void
  onMove: (day: Date) => void
  onDelete: () => void
  onClear: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    rootRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [menuOpen])

  const closeMenu = () => { setMenuOpen(false); triggerRef.current?.focus() }
  const pick = (day: Date) => { setMenuOpen(false); onMove(day) }
  const options = [
    { label: 'Hôm nay', day: dayFrom(now, 0) },
    { label: 'Ngày mai', day: dayFrom(now, 1) },
    { label: 'Thứ Hai tuần sau', day: nextMonday(now) },
  ]

  return <div className="bulk-bar" role="toolbar" aria-label="Thao tác với các việc đã chọn">
    <span className="bulk-count" role="status">{count} việc đã chọn</span>
    <div className="bulk-actions">
      {allDone
        ? <Button size="sm" onClick={onReopen}><RotateCcw size={15} aria-hidden="true" /> Mở lại</Button>
        : <Button size="sm" onClick={onComplete}><Check size={15} aria-hidden="true" /> Đánh dấu xong</Button>}
      <div className="bulk-move" ref={rootRef}>
        <Button
          ref={triggerRef}
          size="sm"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? menuId : undefined}
          onClick={() => setMenuOpen(value => !value)}
        ><CalendarClock size={15} aria-hidden="true" /> Dời ngày <ChevronDown size={14} aria-hidden="true" /></Button>
        {menuOpen && <div id={menuId} className="menu bulk-move-menu" role="menu" aria-label="Dời sang ngày" onKeyDown={event => {
          const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"], input'))
          const index = items.indexOf(document.activeElement as HTMLElement)
          if (event.key === 'Escape') { event.preventDefault(); closeMenu(); return }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
          }
        }}>
          {options.map(option => <button key={option.label} type="button" role="menuitem" tabIndex={-1} className="menu-item" onClick={() => pick(option.day)}>
            <span className="menu-item-label">{option.label}</span>
            <span className="menu-item-hint">{option.day.getDate()}/{option.day.getMonth() + 1}</span>
          </button>)}
          <div className="menu-separator" role="separator" />
          <label className="bulk-move-date">
            <span>Ngày khác</span>
            <input type="date" min={calendarDateKey(now)} onChange={event => {
              if (event.target.value) pick(new Date(`${event.target.value}T00:00:00`))
            }} />
          </label>
        </div>}
      </div>
      <Button size="sm" variant="danger" onClick={onDelete}><Trash2 size={15} aria-hidden="true" /> Xóa</Button>
    </div>
    <button type="button" className="bulk-clear" onClick={onClear} aria-label="Bỏ chọn tất cả" title="Bỏ chọn (Esc)">
      <Kbd keys={['Esc']} /><X size={16} aria-hidden="true" />
    </button>
  </div>
}
