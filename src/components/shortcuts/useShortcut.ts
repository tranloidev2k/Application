'use client'

import { useEffect, useRef } from 'react'
import { registerShortcut, ShortcutAction, ShortcutHandler } from './shortcutRegistry'

/** Registers `handler` for `action` while the component is mounted; the latest `handler` always runs (no re-register). */
export function useShortcut(action: ShortcutAction, handler: ShortcutHandler | undefined) {
  const handlerRef = useRef(handler)
  useEffect(() => { handlerRef.current = handler }, [handler])
  const enabled = !!handler
  useEffect(() => {
    if (!enabled) return
    return registerShortcut(action, context => handlerRef.current?.(context))
  }, [action, enabled])
}
