'use client'

import { KeyboardEvent, MouseEvent, useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { Status, STATUSES, STATUS_META } from '../../types'
import { isInteractiveTarget } from '../../utils/interactive'
import { buttonClass } from './Button'

const ITEM_HEIGHT = 36
const MENU_CHROME = 14 // padding and border around the items
const SEPARATOR_HEIGHT = 9
const MENU_WIDTH = 210
const GAP = 4
const EDGE = 8

type MenuPosition = { left: number; top?: number; bottom?: number }

/**
 * Below the trigger when the menu fits there (or there is more room below), otherwise above it, kept inside the viewport.
 * `end` lines the menu's right edge up with the trigger's (for a small trigger at the right of a card).
 */
function menuPosition(trigger: DOMRect, itemCount: number, align: 'start' | 'end', extraHeight = 0): MenuPosition {
  const height = itemCount * ITEM_HEIGHT + MENU_CHROME + extraHeight
  const preferred = align === 'end' ? trigger.right - MENU_WIDTH : trigger.left
  const left = Math.max(EDGE, Math.min(preferred, window.innerWidth - MENU_WIDTH - EDGE))
  const below = window.innerHeight - trigger.bottom - GAP - EDGE
  if (below >= height || below >= trigger.top) return { left, top: trigger.bottom + GAP }
  return { left, bottom: window.innerHeight - trigger.top + GAP }
}

/** The status as a static lozenge: a tone dot and the label. */
function Lozenge({ status }: { status: Status }) {
  const meta = STATUS_META[status]
  return <span className={`status-lozenge ${meta.tone}`}>{meta.label}</span>
}

type MenuProps = {
  /** Limits the choices; defaults to every status. */
  statuses?: Status[]
  /** Appended to the trigger's accessible name, e.g. the job title, so many triggers on one page stay distinguishable. */
  contextLabel?: string
  variant?: 'lozenge' | 'icon' | 'button'
  /** The visible text of the `button` variant. */
  label?: string
  extraAction?: { label: string; onSelect: () => void }
}

/**
 * The one status component. Without `onChange` it is a static lozenge. With `onChange` the lozenge is a menu button:
 * one click opens a fixed menu of statuses, one more picks the new one.
 * `onChange` only fires for a different status; route it through useStatusChange so the shared rule applies.
 * Clicks on the trigger and inside the menu never reach a clickable parent (row or card). An outside click only
 * dismisses the menu: it does not also activate a non-interactive parent such as a row.
 * The menu is portalled to <body>, so a scrolling or draggable ancestor (a board column or card) never clips or drags it.
 * The `icon` variant is a small chevron button named 'Đổi trạng thái {contextLabel}', for places where the status is
 * already shown (a board column). The `button` variant is a secondary button showing `label` (the detail page's 'Đóng đơn').
 * `extraAction` adds one plain item after the statuses, behind a separator (e.g. 'Chọn trạng thái khác…').
 */
export function StatusLozenge({ status, onChange, ...menu }: { status: Status; onChange?: (status: Status) => void } & MenuProps) {
  if (!onChange) return <Lozenge status={status} />
  return <StatusMenu status={status} onSelect={onChange} {...menu} />
}

function StatusMenu({ status, onSelect, statuses = STATUSES, contextLabel, variant = 'lozenge', label, extraAction }: { status: Status; onSelect: (status: Status) => void } & MenuProps) {
  const [position, setPosition] = useState<MenuPosition | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const open = position !== null

  const close = useCallback((returnFocus: boolean) => {
    setPosition(null)
    if (returnFocus) triggerRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const menu = menuRef.current
    if (!open || !menu) return
    const current = menu.querySelector<HTMLElement>('[aria-checked="true"]') ?? menu.querySelector<HTMLElement>('[role="menuitemradio"]')
    current?.focus({ preventScroll: true })

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (menu.contains(target) || triggerRef.current?.contains(target)) return
      setPosition(null)
      // Swallow the click that ends this press unless it lands on a control, so dismissing never opens a row.
      const swallow = (click: Event) => {
        if (isInteractiveTarget(click.target)) return
        click.preventDefault()
        click.stopPropagation()
      }
      // The guard outlives the menu and removes itself after the press ends (or after a safety timeout).
      const release = () => window.setTimeout(() => document.removeEventListener('click', swallow, true), 0)
      document.addEventListener('click', swallow, true)
      document.addEventListener('pointerup', release, { capture: true, once: true })
      document.addEventListener('pointercancel', release, { capture: true, once: true })
      window.setTimeout(release, 1500)
    }
    const onViewportChange = () => {
      const hadFocus = menu.contains(document.activeElement)
      setPosition(null)
      if (hadFocus) triggerRef.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('scroll', onViewportChange, true)
    window.addEventListener('resize', onViewportChange)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('scroll', onViewportChange, true)
      window.removeEventListener('resize', onViewportChange)
    }
  }, [open])

  const openMenu = (trigger: HTMLElement) => setPosition(menuPosition(
    trigger.getBoundingClientRect(),
    statuses.length + (extraAction ? 1 : 0),
    variant === 'lozenge' ? 'start' : 'end',
    extraAction ? SEPARATOR_HEIGHT : 0,
  ))

  const onTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (open) close(false)
    else openMenu(event.currentTarget)
  }

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    event.stopPropagation()
    if (!open) openMenu(event.currentTarget)
  }

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitemradio"], [role="menuitem"]'))
    const index = items.indexOf(document.activeElement as HTMLElement)
    let next: number
    switch (event.key) {
      case 'ArrowDown': next = (index + 1) % items.length; break
      case 'ArrowUp': next = (index - 1 + items.length) % items.length; break
      case 'Home': next = 0; break
      case 'End': next = items.length - 1; break
      case 'Escape':
        event.preventDefault()
        event.stopPropagation()
        close(true)
        return
      case 'Tab':
        // Focus goes back to the trigger first, so the browser's own Tab move continues from there.
        close(true)
        return
      default:
        return
    }
    event.preventDefault()
    event.stopPropagation()
    items[next]?.focus()
  }

  const choose = (next: Status) => {
    close(true)
    if (next !== status) onSelect(next)
  }

  return <>
    <button
      ref={triggerRef}
      type="button"
      className={variant === 'icon' ? 'status-trigger-icon' : variant === 'button' ? `${buttonClass('secondary', 'sm')} status-trigger-button` : 'status-trigger'}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? menuId : undefined}
      aria-label={variant === 'icon' ? `Đổi trạng thái ${contextLabel ?? ''}`.trim() : undefined}
      title={variant === 'icon' ? 'Đổi trạng thái' : undefined}
      onClick={onTriggerClick}
      onKeyDown={onTriggerKeyDown}
    >
      {variant === 'icon' ? <ChevronDown size={16} aria-hidden="true" /> : variant === 'button' ? <>
        {label}
        <ChevronDown size={16} aria-hidden="true" />
      </> : <>
        <Lozenge status={status} />
        <span className="sr-only">, đổi trạng thái{contextLabel ? ` đơn ${contextLabel}` : ''}</span>
        <ChevronDown className="status-trigger-chevron" size={15} aria-hidden="true" />
      </>}
    </button>
    {position && createPortal(<div
      ref={menuRef}
      id={menuId}
      className="menu status-menu"
      role="menu"
      aria-label="Đổi trạng thái"
      style={{ left: position.left, top: position.top, bottom: position.bottom }}
      onKeyDown={onMenuKeyDown}
      onClick={event => event.stopPropagation()}
    >
      {statuses.map(option => {
        const meta = STATUS_META[option]
        const checked = option === status
        return <button key={option} type="button" role="menuitemradio" aria-checked={checked} tabIndex={-1} className="menu-item" onClick={() => choose(option)}>
          <span className={`status-dot ${meta.tone}`} aria-hidden="true" />
          <span className="menu-item-label">{meta.label}</span>
          {checked && <Check className="menu-item-check" size={16} aria-hidden="true" />}
        </button>
      })}
      {extraAction && <>
        <div className="menu-separator" role="separator" />
        <button type="button" role="menuitem" tabIndex={-1} className="menu-item" onClick={() => { close(true); extraAction.onSelect() }}>
          <span className="menu-item-label">{extraAction.label}</span>
        </button>
      </>}
    </div>, document.body)}
  </>
}

const STEP = new Map([['ArrowRight', 1], ['ArrowDown', 1], ['ArrowLeft', -1], ['ArrowUp', -1]])

/**
 * Every status as a lozenge, with radio-group semantics (forms and the status modal): one tab stop (the selected chip), arrow keys and Home/End move the selection.
 * Name it with `labelledBy` (the id of a visible label) or it falls back to an aria-label.
 */
export function StatusLozengeGroup({ value, onChange, autoFocusSelected = false, labelledBy }: { value: Status; onChange: (status: Status) => void; autoFocusSelected?: boolean; labelledBy?: string }) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = STATUSES.indexOf(value)
    const step = STEP.get(event.key)
    const index = event.key === 'Home' ? 0
      : event.key === 'End' ? STATUSES.length - 1
        : step ? (current + step + STATUSES.length) % STATUSES.length
          : -1
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    if (index !== current) onChange(STATUSES[index])
    event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[index]?.focus()
  }
  return <div className="status-picker" role="radiogroup" aria-label={labelledBy ? undefined : 'Trạng thái đơn ứng tuyển'} aria-labelledby={labelledBy} onKeyDown={onKeyDown}>
    {STATUSES.map(status => {
      const meta = STATUS_META[status]
      const selected = value === status
      return <button type="button" role="radio" aria-checked={selected} tabIndex={selected ? 0 : -1} key={status} data-autofocus={autoFocusSelected && selected ? '' : undefined} className={`status-choice ${meta.tone} ${selected ? 'selected' : ''}`} onClick={() => onChange(status)}>
        <strong>{meta.label}</strong>
        {selected && <Check size={16} aria-hidden="true" />}
      </button>
    })}
  </div>
}
