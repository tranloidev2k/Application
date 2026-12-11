'use client'

import { ReactNode, useRef } from 'react'
import { X } from 'lucide-react'
import { DIALOG_LAYER, useDialogFocus } from './useDialogFocus'

/**
 * A modal panel that slides in from the right edge (full screen on phones): sticky header with the title and a close
 * button, a scrolling body and a sticky footer for actions. The scrim, Escape and the close button close it; Tab stays
 * inside, and focus returns to the opener on close. The panel itself takes focus on open so reading starts at the top.
 */
export function SidePanel({ labelledBy, header, footer, onClose, className = '', children }: {
  labelledBy: string
  /** Header content; the close button is added after it. */
  header: ReactNode
  footer?: ReactNode
  onClose: () => void
  className?: string
  children: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  useDialogFocus(panelRef, onClose)

  return <div className="side-panel-backdrop" role="presentation" onMouseDown={event => {
    if (event.target !== event.currentTarget) return
    event.preventDefault()
    onClose()
  }}>
    <div ref={panelRef} className={`side-panel ${className}`.trim()} {...{ [DIALOG_LAYER]: '' }} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1}>
      <div className="side-panel-head">
        <div className="side-panel-title">{header}</div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Đóng"><X size={20} /></button>
      </div>
      <div className="side-panel-body">{children}</div>
      {footer && <div className="side-panel-footer">{footer}</div>}
    </div>
  </div>
}
