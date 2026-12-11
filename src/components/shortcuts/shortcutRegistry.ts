/**
 * Page-level handlers for the app's keyboard shortcuts. The global listener (useGlobalShortcuts) owns the keys; a page
 * that has its own meaning for an action (C on /tasks opens 'Thêm việc', X selects the focused row) registers a handler
 * here while it is mounted. The most recently registered handler for an action runs; with none, the listener's
 * fallback applies (C opens 'Thêm đơn ứng tuyển', / focuses the page's search box).
 */
export type ShortcutAction = 'create' | 'search' | 'toggle-select' | 'clear-selection'
/** Context for row actions: the `data-nav-key` of the focused list row, if any. */
export type ShortcutContext = { navKey?: string }
/** Return false to let the next handler (or the fallback) take the key. */
export type ShortcutHandler = (context: ShortcutContext) => boolean | void

const handlers = new Map<ShortcutAction, ShortcutHandler[]>()

export function registerShortcut(action: ShortcutAction, handler: ShortcutHandler) {
  const list = handlers.get(action) ?? []
  handlers.set(action, [...list, handler])
  return () => { handlers.set(action, (handlers.get(action) ?? []).filter(item => item !== handler)) }
}

/** Runs the latest handler that accepts the action; true when one did. */
export function runShortcut(action: ShortcutAction, context: ShortcutContext = {}) {
  const list = handlers.get(action) ?? []
  for (let index = list.length - 1; index >= 0; index -= 1) {
    if (list[index](context) !== false) return true
  }
  return false
}
