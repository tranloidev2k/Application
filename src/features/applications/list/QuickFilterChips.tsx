'use client'

import { QUICK_FILTERS, QuickFilter } from './quickFilters'

/** One-click answers to the common questions; one at a time, a second click turns it off. */
export function QuickFilterChips({ value, counts, onChange }: {
  value: QuickFilter | ''
  counts: Record<QuickFilter, number>
  onChange: (value: QuickFilter | '') => void
}) {
  return <div className="quick-filters" role="group" aria-label="Lọc nhanh">
    {QUICK_FILTERS.map(filter => <button
      key={filter.value}
      type="button"
      className="chip quick-filter"
      aria-pressed={value === filter.value}
      title={filter.hint}
      onClick={() => onChange(value === filter.value ? '' : filter.value)}
    >
      {filter.label} <span className="count-pill">{counts[filter.value]}</span>
    </button>)}
  </div>
}
