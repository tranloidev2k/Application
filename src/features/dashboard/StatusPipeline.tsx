'use client'

import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { Status, STATUS_META } from '../../types'

const STEPS: Status[] = ['SAVED', 'APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER']

/** Stage pipeline SAVED → OFFER with a count, a label and a bar per step; closed outcomes on one muted line below. */
export function StatusPipeline({ counts, total }: { counts: Record<Status, number>; total: number }) {
  return <section className="panel pipeline" aria-labelledby="pipeline-title">
    <div className="panel-head">
      <h2 id="pipeline-title">Tiến độ ứng tuyển · {total} đơn</h2>
    </div>
    <ol className="pipeline-steps">
      {STEPS.map((status, index) => {
        const label = STATUS_META[status].label
        const count = counts[status]
        const width = total ? count / total * 100 : 0
        return <li key={status} className={`pipeline-step step-${status.toLowerCase()} ${count ? '' : 'is-empty'}`}>
          {index > 0 && <ChevronRight className="pipeline-arrow" size={14} aria-hidden="true" />}
          <Link className="pipeline-step-body" href={`/applications?status=${status}`} aria-label={`${label}: ${count} đơn`}>
            <span className="pipeline-count">{count}</span>
            <span className="pipeline-label">{label}</span>
            <span className="pipeline-bar"><i style={{ width: `${width}%` }} /></span>
          </Link>
        </li>
      })}
    </ol>
    <p className="pipeline-closed">
      Đã đóng: <Link href="/applications?status=REJECTED">{counts.REJECTED} bị từ chối</Link> · <Link href="/applications?status=WITHDRAWN">{counts.WITHDRAWN} đã rút</Link>
    </p>
  </section>
}
