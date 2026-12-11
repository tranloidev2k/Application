'use client'

import { Keyboard } from 'lucide-react'
import { Kbd } from '../ui/Kbd'
import { openShortcutsSheet } from './KeyboardShortcuts'

/** Sidebar footer entry to the '?' sheet, styled as a nav item like the theme switch above it. Hidden on touch screens. */
export function ShortcutsButton({ collapsed }: { collapsed: boolean }) {
  return <button type="button" className="nav-item shortcuts-button" onClick={openShortcutsSheet} aria-keyshortcuts="Shift+?" title={collapsed ? 'Phím tắt (?)' : undefined}>
    <Keyboard size={19} aria-hidden="true" />
    <span className="nav-label">Phím tắt</span>
    <Kbd keys={['?']} className="nav-kbd" />
  </button>
}
