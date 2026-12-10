'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { parseKinds, parseRange, parseSort, TaskKind, TaskRange, TaskSort } from './taskListQuery'

/**
 * Search, time range, kinds, 'Ẩn việc đã xong' and sort for /tasks, initialised from the URL and mirrored back with
 * replaceState (q, range, kind, done, sort), like the applications list.
 */
export function useTaskListQuery() {
  const params = useSearchParams()
  const [query, setQuery] = useState(() => params.get('q') || '')
  const [range, setRange] = useState<TaskRange>(() => parseRange(params.get('range')))
  const [kinds, setKinds] = useState<TaskKind[]>(() => parseKinds(params.get('kind')))
  const [hideCompleted, setHideCompleted] = useState(() => params.get('done') === 'hide')
  const [sort, setSort] = useState<TaskSort>(() => parseSort(params.get('sort')))

  useEffect(() => {
    const next = new URLSearchParams()
    if (query) next.set('q', query)
    if (range !== 'upcoming') next.set('range', range)
    if (kinds.length) next.set('kind', kinds.join(','))
    if (hideCompleted) next.set('done', 'hide')
    if (sort !== 'time-asc') next.set('sort', sort)
    window.history.replaceState({}, '', `/tasks${next.size ? `?${next}` : ''}`)
  }, [query, range, kinds, hideCompleted, sort])

  const filtersActive = !!query || kinds.length > 0 || hideCompleted
  const clear = () => { setQuery(''); setKinds([]); setHideCompleted(false) }

  return { query, setQuery, range, setRange, kinds, setKinds, hideCompleted, setHideCompleted, sort, setSort, filtersActive, clear }
}
