'use client'

import { Application } from '../../../types'
import { ClampText } from '../../../components/ui/ClampText'

/**
 * The application's own words: the job description, the quick note and the CV that was sent. Short facts (dates,
 * source, contact) live in 'Chi tiết'. Nothing renders while all three are empty.
 */
export function AboutPanel({ application }: { application: Application }) {
  const { description, notes, cvContent } = application
  if (!description?.trim() && !notes?.trim() && !cvContent?.trim()) return null
  return <section className="panel about-panel" aria-label="Mô tả và ghi chú">
    {description?.trim() && <div className="about-block">
      <h2>Mô tả công việc</h2>
      <ClampText text={description} />
    </div>}
    {notes?.trim() && <div className="about-block">
      <h2>Ghi chú nhanh</h2>
      <p className="about-note">{notes}</p>
    </div>}
    {cvContent?.trim() && <div className="about-block">
      <h2>Nội dung CV đã sử dụng</h2>
      <ClampText text={cvContent} className="cv-box" />
    </div>}
  </section>
}
