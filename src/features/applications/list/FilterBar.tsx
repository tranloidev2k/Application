'use client'

import { ReactNode } from 'react'
import { ChevronDown, Search } from 'lucide-react'

/** Search and source, then the page's view controls ('View', 'Hiển thị'). Status filtering lives in StatusTabs. */
export function FilterBar({ query, onQuery, source, sources, onSource, children }: {
  query: string
  onQuery: (value: string) => void
  source: string
  sources: string[]
  onSource: (value: string) => void
  children?: ReactNode
}) {
  return <div className="filter-bar">
    <label className="search-box">
      <Search size={18} aria-hidden="true" />
      <input aria-label="Tìm kiếm" placeholder="Tìm công ty hoặc vị trí..." value={query} onChange={event => onQuery(event.target.value)} />
    </label>
    <label className="select-control">
      <select aria-label="Lọc nguồn" value={source} onChange={event => onSource(event.target.value)}>
        <option value="">Mọi nguồn</option>
        {sources.map(item => <option key={item} value={item}>{item}</option>)}
      </select>
      <ChevronDown size={15} aria-hidden="true" />
    </label>
    {children}
  </div>
}
