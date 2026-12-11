'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import { useNavigate } from '../../hooks/useNavigate'
import { Button } from '../ui/Button'
import { Kbd } from '../ui/Kbd'
import { Modal } from '../ui/Modal'
import { DIALOG_LAYER } from '../ui/useDialogFocus'
import { activeNavItem, moveNavFocus, NAV_KEY } from './navigation'
import { runShortcut } from './shortcutRegistry'
import { GO_TO, SHORTCUT_GROUPS } from './shortcutList'

/** Fired by anything that wants the '?' sheet open (the sidebar's 'Phím tắt' button). */
export const OPEN_SHORTCUTS_EVENT = 'trackly:open-shortcuts'
export const openShortcutsSheet = () => window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT))

/** How long 'G' waits for its second key. */
const SEQUENCE_MS = 1500

/** Typing in a field, or working inside an open menu: single-letter keys belong to that control. */
function keyBelongsToControl(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable || target.closest('[role="menu"], [role="listbox"], [role="dialog"]')) return true
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true
  return target instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(target.type)
}

/**
 * The app-wide keyboard layer, mounted once in AppShell: '?' opens the sheet of shortcuts, 'G' then H/T/L/D changes
 * page, C creates, / searches, J/K walk the rows of a list or board, X and Esc drive the row selection. Page-specific
 * meanings come from shortcutRegistry. Nothing fires while a dialog is open, while typing, or with Ctrl/Cmd/Alt held,
 * so browser and screen-reader shortcuts are left alone.
 */
export function KeyboardShortcuts() {
  const navigate = useNavigate()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [pendingGo, setPendingGo] = useState(false)
  const goTimerRef = useRef(0)
  const goPendingRef = useRef(false)

  useEffect(() => {
    const open = () => setSheetOpen(true)
    window.addEventListener(OPEN_SHORTCUTS_EVENT, open)
    return () => window.removeEventListener(OPEN_SHORTCUTS_EVENT, open)
  }, [])

  useEffect(() => {
    const endGo = () => {
      window.clearTimeout(goTimerRef.current)
      goPendingRef.current = false
      setPendingGo(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
      if (document.querySelector(`[${DIALOG_LAYER}]`) || keyBelongsToControl(event.target)) return
      // Shift only counts for '?' (Shift+/ on most layouts); Shift+letter is left to the browser.
      if (event.shiftKey && event.key !== '?') return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key

      if (goPendingRef.current) {
        endGo()
        const path = GO_TO[key]
        if (path) {
          event.preventDefault()
          navigate(path)
        }
        return
      }

      const handled = (() => {
        switch (key) {
          case '?': setSheetOpen(true); return true
          case 'g':
            goPendingRef.current = true
            setPendingGo(true)
            window.clearTimeout(goTimerRef.current)
            goTimerRef.current = window.setTimeout(endGo, SEQUENCE_MS)
            return true
          case 'c':
            if (!runShortcut('create')) navigate('/applications/new')
            return true
          case '/': return runShortcut('search') || focusPageSearch()
          case 'j': return moveNavFocus(1)
          case 'k': return moveNavFocus(-1)
          case 'x': return runShortcut('toggle-select', { navKey: activeNavItem()?.getAttribute(NAV_KEY) ?? undefined })
          case 'Escape': return runShortcut('clear-selection')
          default: return false
        }
      })()
      if (handled) event.preventDefault()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      endGo()
    }
  }, [navigate])

  return <>
    {pendingGo && <div className="shortcut-pending" role="status"><Kbd keys={['G']} /> <span>rồi H, T, L hoặc D</span></div>}
    {sheetOpen && <ShortcutsSheet onClose={() => setSheetOpen(false)} />}
  </>
}

/** The page's search box: one marked `data-shortcut-search`, else the first `.search-box` input in the page. */
function focusPageSearch() {
  const input = document.querySelector<HTMLInputElement>('main [data-shortcut-search]') ?? document.querySelector<HTMLInputElement>('main .search-box input')
  if (!input || input.getClientRects().length === 0) return false
  input.focus()
  input.select()
  return true
}

function ShortcutsSheet({ onClose }: { onClose: () => void }) {
  return <Modal title="Phím tắt" description="Dùng được ở mọi màn, trừ khi đang gõ trong ô nhập." onClose={onClose} footer={<Button variant="primary" onClick={onClose} data-autofocus>Đã hiểu</Button>}>
    <div className="shortcut-sheet">
      {SHORTCUT_GROUPS.map(group => <section key={group.title} className="shortcut-group">
        <h3>{group.title}</h3>
        <dl>
          {group.rows.map(row => <div className="shortcut-row" key={row.label}>
            <dt>{row.keys.map((keys, index) => <Fragment key={keys.join('+')}>
              {index > 0 && <span className="shortcut-or">hoặc</span>}
              <Kbd keys={keys} />
            </Fragment>)}</dt>
            <dd>{row.label}</dd>
          </div>)}
        </dl>
      </section>)}
    </div>
  </Modal>
}
