'use client'

import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BriefcaseBusiness, CalendarPlus, ChevronDown, ListPlus, Plus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { dialogOpen, isTyping } from '../../utils/keyboard'
import { useCommandMenu } from '../command/CommandMenu'
import { buttonClass } from '../ui/Button'
import { CreateKind, requestCreate } from './createRequest'

const ITEMS: { kind: CreateKind; label: string; icon: LucideIcon }[] = [
  { kind: 'application', label: 'Đơn ứng tuyển', icon: BriefcaseBusiness },
  { kind: 'task', label: 'Việc', icon: ListPlus },
  { kind: 'interview', label: 'Phỏng vấn', icon: CalendarPlus },
]

/**
 * The app's one 'Tạo' button: a menu of what can be created. The page in view creates in place when it can (a task on
 * 'Công việc' or the calendar, an interview on an application's page); otherwise it goes where that is done. An
 * interview with no application in view asks which application first. The C key opens the menu.
 */
export function CreateMenu() {
  const router = useRouter()
  const { openCommandMenu } = useCommandMenu()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'c' || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      if (isTyping(event.target) || dialogOpen()) return
      event.preventDefault()
      setOpen(true)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (!open) return
    wrapRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    const onPointerDown = (event: PointerEvent) => { if (!wrapRef.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const choose = (kind: CreateKind) => {
    setOpen(false)
    if (!requestCreate(kind, href => router.push(href))) openCommandMenu('pick-interview')
  }

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'))
    const index = items.indexOf(document.activeElement as HTMLElement)
    const move = (next: number) => { event.preventDefault(); items[(next + items.length) % items.length]?.focus() }
    if (event.key === 'ArrowDown') move(index + 1)
    else if (event.key === 'ArrowUp') move(index - 1)
    else if (event.key === 'Home') move(0)
    else if (event.key === 'End') move(items.length - 1)
    else if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
  }

  return <div className="create-menu" ref={wrapRef}>
    <button
      ref={triggerRef}
      type="button"
      className={buttonClass('primary', 'sm', 'create-trigger')}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? menuId : undefined}
      aria-keyshortcuts="C"
      title="Tạo mới (C)"
      onClick={() => setOpen(value => !value)}
    >
      <Plus size={18} aria-hidden="true" /><span className="create-label">Tạo</span><ChevronDown className="create-chevron" size={15} aria-hidden="true" />
    </button>
    {open && <div id={menuId} className="menu create-dropdown" role="menu" aria-label="Tạo mới" onKeyDown={onMenuKeyDown}>
      {ITEMS.map(({ kind, label, icon: Icon }) => <button key={kind} type="button" role="menuitem" tabIndex={-1} className="menu-item" onClick={() => choose(kind)}>
        <Icon size={16} aria-hidden="true" /><span className="menu-item-label">{label}</span>
      </button>)}
    </div>}
  </div>
}
