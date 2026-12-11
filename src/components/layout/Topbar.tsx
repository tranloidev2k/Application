'use client'

import { Menu, Search } from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import type { Route } from '../../utils/routes'
import { useCommandMenu } from '../command/CommandMenu'
import { CreateMenu } from '../create/CreateMenu'
import { SyncChip } from './SyncChip'
import { TopbarTitle } from './TopbarTitle'

/** A 56px bar: where you are (with the sync state as a dot beside it), search and commands, and the one 'Tạo' button. */
export function Topbar({ route, onMenu }: { route: Route; onMenu: () => void }) {
  const { applications, syncState } = useAppData()
  const { openCommandMenu } = useCommandMenu()
  const application = route.id ? applications.find(item => item.id === route.id && !item.deletedAt) : undefined
  return <header className="topbar">
    <button type="button" className="icon-button mobile-only" onClick={onMenu} aria-label="Mở menu"><Menu size={22} /></button>
    <div className="topbar-where">
      <TopbarTitle route={route} application={application} />
      <SyncChip syncState={syncState} />
    </div>
    <div className="topbar-actions">
      <button type="button" className="topbar-search" onClick={() => openCommandMenu()} aria-keyshortcuts="Control+K Meta+K" aria-label="Tìm kiếm và lệnh">
        <Search size={16} aria-hidden="true" />
        <span className="topbar-search-label">Tìm hoặc chạy lệnh…</span>
        <kbd className="kbd" aria-hidden="true">Ctrl K</kbd>
      </button>
      <CreateMenu />
    </div>
  </header>
}
