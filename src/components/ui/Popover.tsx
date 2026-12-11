'use client'

import { ReactNode, useEffect, useId, useRef, useState } from 'react'

/**
 * A button that opens a small non-modal panel under it (role="dialog"): for menus that hold form controls, such as
 * 'Hiển thị'. Opening moves focus to the first control inside; Escape, a click outside or `close()` shut it, and
 * Escape and `close()` hand focus back to the button. The page stays usable while it is open.
 */
export function Popover({ label, trigger, triggerClassName = '', panelClassName = '', align = 'end', children }: {
  /** The panel's accessible name. */
  label: string
  /** The button's content. */
  trigger: ReactNode
  triggerClassName?: string
  panelClassName?: string
  align?: 'start' | 'end'
  children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const triggerId = useId()
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    rootRef.current?.querySelector<HTMLElement>('.popover-panel :is(button, input, select, textarea, [tabindex]):not([disabled]):not([tabindex="-1"])')?.focus()
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const close = () => {
    setOpen(false)
    document.getElementById(triggerId)?.focus()
  }

  return <div className="popover" ref={rootRef}>
    <button
      id={triggerId}
      type="button"
      className={triggerClassName}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      onClick={() => setOpen(value => !value)}
    >{trigger}</button>
    {open && <div
      id={panelId}
      className={`popover-panel align-${align} ${panelClassName}`.trim()}
      role="dialog"
      aria-label={label}
      onKeyDown={event => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        close()
      }}
    >{children(close)}</div>}
  </div>
}
