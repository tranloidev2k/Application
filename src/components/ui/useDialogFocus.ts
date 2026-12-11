'use client'

import { RefObject, useEffect, useRef, useState } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
/** Every open dialog (Modal, SidePanel) carries this attribute; only the top-most one answers Escape and Tab. */
export const DIALOG_LAYER = 'data-dialog-layer'

/**
 * Focus and keyboard handling shared by modal dialogs: locks page scroll, moves focus inside on open (to
 * `initialFocus()` or the dialog itself), keeps Tab inside, closes on Escape, and on close restores scroll and returns
 * focus to the element that was focused when the dialog opened. Mount-only: a fresh `onClose` never re-runs it.
 */
export function useDialogFocus(dialogRef: RefObject<HTMLElement | null>, onClose: () => void, initialFocus?: (dialog: HTMLElement) => HTMLElement | null | undefined) {
  const onCloseRef = useRef(onClose)
  const initialFocusRef = useRef(initialFocus)
  // Read during the first render, before React applies autoFocus inside the dialog, so focus can return to the opener.
  const [opener] = useState(() => typeof document === 'undefined' ? null : document.activeElement)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const body = document.body
    const previousOverflow = body.style.overflow
    const previousPaddingRight = body.style.paddingRight
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`

    if (!dialog.contains(document.activeElement)) (initialFocusRef.current?.(dialog) ?? dialog).focus()

    const onKeyDown = (event: KeyboardEvent) => {
      const layers = document.querySelectorAll(`[${DIALOG_LAYER}]`)
      if (layers[layers.length - 1] !== dialog) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(element => element.getClientRects().length > 0)
      if (!focusable.length) { event.preventDefault(); return }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      if (event.shiftKey ? active === first || !dialog.contains(active) : active === last || !dialog.contains(active)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      body.style.overflow = previousOverflow
      body.style.paddingRight = previousPaddingRight
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [dialogRef, opener])
}
