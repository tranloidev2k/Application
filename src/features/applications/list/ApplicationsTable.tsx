'use client'

import { Fragment } from 'react'
import { Application } from '../../../types'
import { ApplicationRow, RowHandlers } from './ApplicationRow'
import { GroupKey, groupOf } from './applicationsQuery'
import { useDisplayFields } from './displayFields'

/**
 * A div grid exposed as an ARIA table: header row of column headers, then one row per application. Grouped, each group
 * opens with a heading row (its name and how many applications it holds over every page). Columns the 'Hiển thị'
 * menu hides are left out of the header and the rows.
 */
export function ApplicationsTable({ items, now, group = 'none', groupCounts, ...handlers }: {
  items: Application[]
  now: Date
  group?: GroupKey
  groupCounts?: Map<string, number>
} & RowHandlers) {
  const fields = useDisplayFields()
  const columns = `${fields.next ? '' : 'hide-next'} ${fields.timeline ? '' : 'hide-timeline'}`.trim()
  return <div className={`application-table ${columns}`.trim()} role="table" aria-label="Danh sách đơn ứng tuyển">
    <div className="table-row table-header" role="row">
      <span role="columnheader">Công việc</span>
      <span role="columnheader">Trạng thái</span>
      {fields.next && <span role="columnheader">Việc tiếp theo</span>}
      {fields.timeline && <span role="columnheader">Mốc thời gian</span>}
      <span role="columnheader"><span className="sr-only">Thao tác</span></span>
    </div>
    {items.map((app, index) => {
      const heading = group !== 'none' ? groupOf(app, group).label : ''
      const newGroup = heading && (index === 0 || groupOf(items[index - 1], group).label !== heading)
      return <Fragment key={app.id}>
        {newGroup && <div className="table-group-row" role="row">
          <span role="rowheader" aria-colspan={5}>{heading} <span className="count-pill">{groupCounts?.get(heading) ?? ''}</span></span>
        </div>}
        <ApplicationRow app={app} now={now} {...handlers} />
      </Fragment>
    })}
  </div>
}
