'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { parseKinds, parseSort, parseTab, TaskKind, TaskSort, TaskTab } from './taskListQuery'

/**
 * Search, tab, kinds and sort for /tasks, initialised from the URL and mirrored back with replaceState (q, tab, kind,
 * sort), like the applications list. The older '?range=' links still open the matching tab.
 */
export function useTaskListQuery() {
  const params = useSearchParams()
  const [query, setQuery] = useState(() => params.get('q') || '')
  const [tab, setTab] = useState<TaskTab>(() => parseTab(params.get('tab'), params.get('range')))
  const [kinds, setKinds] = useState<TaskKind[]>(() => parseKinds(params.get('kind')))
  const [sort, setSort] = useState<TaskSort>(() => parseSort(params.get('sort')))

  useEffect(() => {
    const next = new URLSearchParams()
    if (query) next.set('q', query)
    if (tab !== 'todo') next.set('tab', tab)
    if (kinds.length) next.set('kind', kinds.join(','))
    if (sort !== 'time-asc') next.set('sort', sort)
    window.history.replaceState({}, '', `/tasks${next.size ? `?${next}` : ''}`)
  }, [query, tab, kinds, sort])

  const filtersActive = !!query || kinds.length > 0
  const clear = () => { setQuery(''); setKinds([]) }

  return { query, setQuery, tab, setTab, kinds, setKinds, sort, setSort, filtersActive, clear }
}
