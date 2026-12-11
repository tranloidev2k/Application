/** What the '?' sheet lists, grouped as it shows them. Keys are drawn as key caps, in order. */
export type ShortcutRow = { keys: string[][]; label: string }
export type ShortcutGroup = { title: string; rows: ShortcutRow[] }

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  { title: 'Chung', rows: [
    { keys: [['?']], label: 'Mở bảng phím tắt này' },
    { keys: [['C']], label: 'Mở menu Tạo (đơn, việc, phỏng vấn)' },
    { keys: [['Ctrl', 'K']], label: 'Tìm hoặc chạy lệnh' },
    { keys: [['/']], label: 'Tìm kiếm trong màn hiện tại' },
    { keys: [['Esc']], label: 'Đóng hộp thoại, bỏ chọn các dòng' },
  ] },
  { title: 'Chuyển màn', rows: [
    { keys: [['G', 'H']], label: 'Hôm nay' },
    { keys: [['G', 'T']], label: 'Công việc' },
    { keys: [['G', 'L']], label: 'Lịch công việc' },
    { keys: [['G', 'D']], label: 'Đơn ứng tuyển' },
  ] },
  { title: 'Danh sách và bảng', rows: [
    { keys: [['J'], ['K']], label: 'Xuống, lên một dòng' },
    { keys: [['Enter']], label: 'Mở dòng đang chọn' },
    { keys: [['Space']], label: 'Xem nhanh việc (Công việc)' },
    { keys: [['X']], label: 'Chọn hoặc bỏ chọn dòng (Công việc)' },
    { keys: [['Shift', 'Click']], label: 'Chọn một dải dòng (Công việc)' },
  ] },
]

/** 'G' then one of these opens the page. */
export const GO_TO: Record<string, string> = { h: '/', t: '/tasks', l: '/calendar', d: '/applications' }
