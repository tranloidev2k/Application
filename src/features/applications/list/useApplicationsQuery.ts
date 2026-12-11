'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Application, Status } from '../../../types'
import { countByStatus, GroupKey, groupApplications, groupOf, matchesQuery, PAGE_SIZE, parseGroup, parsePage, parseSort, parseStatuses, sortApplications, SortKey } from './applicationsQuery'
import { publishApplicationsParams } from './savedViews'
import type { ApplicationsView } from './useApplicationsView'
import { parseQuickFilter, QUICK_FILTERS, QuickFilter, quickFilterTest } from './quickFilters'

/**
 * Search, source, quick filter, status, sort, grouping and page for /applications, initialised from the URL and mirrored
 * back with replaceState (view, q, quick, status, source, sort, group, page, peek). The list and the board apply the same
 * filters. Quick-filter counts are taken after search and source; status counts after search, source and the quick
 * filter, before the status filter. `page` (list only) is clamped to the last page by derivation, never by an effect.
 * While `paused` (data still loading) the URL is left untouched so a shared link survives the first render.
 */
export function useApplicationsQuery(applications: Application[], paused: boolean, view: ApplicationsView, now: Date) {
  const params = useSearchParams()
  const [query, setQueryState] = useState(() => params.get('q') || '')
  const [statuses, setStatusesState] = useState<Status[]>(() => parseStatuses(params.get('status')))
  const [source, setSourceState] = useState(() => params.get('source') || '')
  const [quick, setQuickState] = useState<QuickFilter | ''>(() => parseQuickFilter(params.get('quick')))
  const [sort, setSortState] = useState<SortKey>(() => parseSort(params.get('sort')))
  const [group, setGroupState] = useState<GroupKey>(() => parseGroup(params.get('group')))
  const [page, setPage] = useState(() => parsePage(params.get('page')))
  // The application open in the side peek; kept in the URL so a reload or a shared link reopens it.
  const [peek, setPeek] = useState(() => params.get('peek') || '')

  const live = useMemo(() => applications.filter(app => !app.deletedAt), [applications])
  const sources = useMemo(() => {
    const values = new Set(live.map(app => app.source).filter((value): value is string => Boolean(value)))
    if (source) values.add(source)
    return [...values].sort((a, b) => a.localeCompare(b, 'vi'))
  }, [live, source])
  const sourced = useMemo(() => live.filter(app => matchesQuery(app, query) && (!source || app.source === source)), [live, query, source])
  const quickCounts = useMemo(() => Object.fromEntries(QUICK_FILTERS.map(({ value }) => [value, sourced.filter(quickFilterTest(value, now)).length])) as Record<QuickFilter, number>, [sourced, now])
  const searched = useMemo(() => quick ? sourced.filter(quickFilterTest(quick, now)) : sourced, [sourced, quick, now])
  const statusCounts = useMemo(() => countByStatus(searched), [searched])
  const sorted = useMemo(() => sortApplications(searched, sort), [searched, sort])
  const filtered = useMemo(() => groupApplications(statuses.length ? sorted.filter(app => statuses.includes(app.status)) : sorted, group), [sorted, statuses, group])
  /** How many applications each group heading of the list holds (over every page). */
  const groupCounts = useMemo(() => {
    const counts = new Map<string, number>()
    if (group !== 'none') filtered.forEach(app => {
      const { label } = groupOf(app, group)
      counts.set(label, (counts.get(label) ?? 0) + 1)
    })
    return counts
  }, [filtered, group])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const pageItems = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  // Everything a saved view keeps: the URL without the page.
  const viewParams = useMemo(() => {
    const next = new URLSearchParams()
    if (view === 'board') next.set('view', 'board')
    if (query) next.set('q', query)
    if (quick) next.set('quick', quick)
    if (statuses.length) next.set('status', statuses.join(','))
    if (source) next.set('source', source)
    if (sort !== 'updated') next.set('sort', sort)
    if (group !== 'none') next.set('group', group)
    return next.toString()
  }, [view, query, quick, statuses, source, sort, group])

  useEffect(() => {
    if (paused) return
    const next = new URLSearchParams(viewParams)
    if (current > 1) next.set('page', String(current))
    if (peek) next.set('peek', peek)
    window.history.replaceState({}, '', `/applications${next.size ? `?${next}` : ''}`)
    publishApplicationsParams(viewParams)
  }, [paused, viewParams, current, peek])
  useEffect(() => () => publishApplicationsParams(null), [])

  // Every filter change starts again from page 1.
  const setQuery = (value: string) => { setQueryState(value); setPage(1) }
  const setStatuses = (value: Status[]) => { setStatusesState(value); setPage(1) }
  const setSource = (value: string) => { setSourceState(value); setPage(1) }
  const setQuick = (value: QuickFilter | '') => { setQuickState(value); setPage(1) }
  const setSort = (value: SortKey) => { setSortState(value); setPage(1) }
  const setGroup = (value: GroupKey) => { setGroupState(value); setPage(1) }
  const clear = () => { setQueryState(''); setQuickState(''); setStatusesState([]); setSourceState(''); setSortState('updated'); setPage(1) }
  /** Opens a saved view: every filter, the sort and the grouping from its params; anything it leaves out is reset. */
  const applyParams = (next: URLSearchParams) => {
    setQueryState(next.get('q') || '')
    setQuickState(parseQuickFilter(next.get('quick')))
    setStatusesState(parseStatuses(next.get('status')))
    setSourceState(next.get('source') || '')
    setSortState(parseSort(next.get('sort')))
    setGroupState(parseGroup(next.get('group')))
    setPage(1)
  }

  return {
    live, sources, quickCounts, statusCounts,
    /** Every application left after all filters, in the current sort: the board's cards, and the list's pages. */
    filtered, pageItems,
    /** Applications left after search, source and the quick filter, before the status filter ('Tất cả'). */
    searchedCount: searched.length,
    query, quick, statuses, source, sort, group, groupCounts, viewParams, peek,
    page: current, totalPages,
    filtersActive: Boolean(query || quick || statuses.length || source || sort !== 'updated'),
    setQuery, setQuick, setStatuses, setSource, setSort, setGroup, setPage, setPeek, clear, applyParams,
  }
}

export type ApplicationsQuery = ReturnType<typeof useApplicationsQuery>
