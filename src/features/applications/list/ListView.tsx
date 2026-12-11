'use client'

import { ApplicationsTable } from './ApplicationsTable'
import type { RowHandlers } from './ApplicationRow'
import { PAGE_SIZE } from './applicationsQuery'
import { FilteredEmpty } from './FilteredEmpty'
import { Pagination } from './Pagination'
import type { ApplicationsQuery } from './useApplicationsQuery'

/** The list view below the filters: a page of rows, or a no-match state. */
export function ListView({ list, now, ...handlers }: { list: ApplicationsQuery; now: Date } & RowHandlers) {
  return <section className="table-panel">
    {list.pageItems.length ? <>
      <ApplicationsTable items={list.pageItems} now={now} group={list.group} groupCounts={list.groupCounts} {...handlers} />
      <Pagination page={list.page} totalPages={list.totalPages} pageSize={PAGE_SIZE} total={list.filtered.length} onPage={list.setPage} />
    </> : <FilteredEmpty list={list} />}
  </section>
}
