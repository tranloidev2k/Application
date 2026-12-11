import Link from 'next/link'
import { buttonClass } from '../src/components/ui/Button'

export default function NotFound() {
  return <div className="page">
    <div className="empty-state large">
      <h1>Không tìm thấy trang</h1>
      <p>Đường dẫn này không tồn tại.</p>
      <Link className={buttonClass('primary')} href="/">Về tổng quan</Link>
    </div>
  </div>
}
