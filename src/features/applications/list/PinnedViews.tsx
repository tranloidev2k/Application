'use client'

import Link from 'next/link'
import { MouseEvent } from 'react'
import { openSavedView, sameParams, useApplicationsParams, useSavedViews, viewHref } from './savedViews'

/**
 * Pinned saved views, under 'Đơn ứng tuyển' in the sidebar (hidden while it is collapsed). From another page a view
 * is a plain link; on /applications it is applied in place, keeping the page (and its scroll) instead of reloading.
 */
export function PinnedViews({ onNavigate, collapsed }: { onNavigate?: () => void; collapsed: boolean }) {
  const views = useSavedViews().filter(view => view.pinned)
  const current = useApplicationsParams()
  if (!views.length || collapsed) return null

  const open = (params: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    onNavigate?.()
    if (current === null || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    openSavedView(params, () => {})
  }

  return <ul className="pinned-views" aria-label="View đã ghim">
    {views.map(view => {
      const active = current !== null && sameParams(view.params, current)
      return <li key={view.id}>
        <Link href={viewHref(view.params)} className={`pinned-view ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined} onClick={open(view.params)}>
          <span className="pinned-view-dot" aria-hidden="true" />
          <span className="nav-label">{view.name}</span>
        </Link>
      </li>
    })}
  </ul>
}
