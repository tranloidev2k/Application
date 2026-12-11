'use client'

import { KeyboardEvent as ReactKeyboardEvent, ReactNode, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { DIALOG_LAYER, useDialogFocus } from './useDialogFocus'

/**
 * Accessible dialog. With `onSubmit`, body and footer are wrapped in a <form>: the footer's primary button must be
 * type="submit" and every other footer button type="button". Never render a Modal with onSubmit inside another <form>.
 * `dirty` ignores backdrop clicks so typed input is not lost; Escape still closes.
 */
export function Modal({ title, description, onClose, onSubmit, dirty = false, children, footer }: {
  title: string
  description?: string
  onClose: () => void
  onSubmit?: () => void
  dirty?: boolean
  children: ReactNode
  footer: ReactNode
}) {
  const titleId = useId()
  const descriptionId = useId()
  const modalRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useDialogFocus(modalRef, onClose, modal =>
    modal.querySelector<HTMLElement>('[autofocus], [data-autofocus]')
    ?? modal.querySelector<HTMLElement>('.modal-body :is(input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]))')
    ?? closeRef.current)

  // Ctrl/Cmd+Enter in a textarea submits, unless the submit button is disabled.
  const submitFromTextarea = (event: ReactKeyboardEvent<HTMLFormElement>) => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.nativeEvent.isComposing || !(event.target instanceof HTMLTextAreaElement)) return
    event.preventDefault()
    const submitter = event.currentTarget.querySelector<HTMLButtonElement>('button[type="submit"]')
    if (submitter?.disabled) return
    event.currentTarget.requestSubmit(submitter ?? undefined)
  }

  const content = <>
    <div className="modal-body">{children}</div>
    <div className="modal-footer">{footer}</div>
  </>
  return <div className="modal-backdrop" role="presentation" onMouseDown={event => {
    if (event.target !== event.currentTarget) return
    event.preventDefault() // keep focus inside the dialog when the click is ignored
    if (!dirty) onClose()
  }}>
    <div ref={modalRef} className="modal" {...{ [DIALOG_LAYER]: '' }} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}>
      <div className="modal-head">
        <div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
        <button ref={closeRef} type="button" className="icon-button" onClick={onClose} aria-label="Đóng"><X size={20} /></button>
      </div>
      {onSubmit ? <form noValidate onSubmit={event => { event.preventDefault(); onSubmit() }} onKeyDown={submitFromTextarea}>{content}</form> : content}
    </div>
  </div>
}
