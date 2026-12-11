'use client'

import { Application, Status } from '../../../types'
import { FilteredEmpty } from '../list/FilteredEmpty'
import type { ApplicationsQuery } from '../list/useApplicationsQuery'
import type { PendingStatusChange } from '../useStatusChange'
import { ApplicationBoard } from './ApplicationBoard'

/** The board view below the filters, which it shares with the list: the same cards in status columns. */
export function BoardView({ list, now, navigate, onOpen, onMove, pending }: {
  list: ApplicationsQuery
  now: Date
  navigate: (to: string) => void
  onOpen: (app: Application) => void
  onMove: (app: Application, status: Status) => void
  pending: PendingStatusChange | null
}) {
  return list.filtered.length
    ? <ApplicationBoard items={list.filtered} statuses={list.statuses} now={now} navigate={navigate} onOpen={onOpen} onMove={onMove} pending={pending} />
    : <section className="table-panel"><FilteredEmpty list={list} /></section>
}
