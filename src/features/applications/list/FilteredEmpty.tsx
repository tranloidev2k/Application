'use client'

import Link from 'next/link'
import { Plus, SearchX, X } from 'lucide-react'
import { STATUS_META } from '../../../types'
import { QUICK_FILTERS } from './quickFilters'
import type { ApplicationsQuery } from './useApplicationsQuery'
import { buttonClass } from '../../../components/ui/Button'

/** No application matches the current filters: say which ones, and offer to clear them. */
export function FilteredEmpty({ list }: { list: ApplicationsQuery }) {
  const { query, quick, statuses, source, clear: onClear } = list
  const parts = [
    query.trim() && `“${query.trim()}”`,
    quick && QUICK_FILTERS.find(filter => filter.value === quick)?.label,
    statuses.map(status => STATUS_META[status].label).join(', '),
    source && `nguồn ${source}`,
  ].filter(Boolean)
  return <div className="empty-state filtered-empty">
    <span aria-hidden="true"><SearchX size={22} /></span>
    <h2>{parts.length ? `Không có đơn nào khớp ${parts.join(' · ')}` : 'Không có đơn nào phù hợp'}</h2>
    <p>Thử từ khóa khác hoặc bỏ bớt bộ lọc.</p>
    <div className="empty-actions">
      <button type="button" className={buttonClass('primary', 'sm')} onClick={onClear}><X size={16} aria-hidden="true" /> Xóa bộ lọc</button>
      <Link className={buttonClass('secondary', 'sm')} href="/applications/new"><Plus size={16} aria-hidden="true" /> Thêm đơn mới</Link>
    </div>
  </div>
}
