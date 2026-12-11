'use client'

import { useState } from 'react'
import { Bookmark, BookmarkPlus, Check, ChevronDown, Pin, PinOff, Trash2 } from 'lucide-react'
import type { ToastFn } from '../../../context/AppDataContext'
import { Button } from '../../../components/ui/Button'
import { Field } from '../../../components/ui/Field'
import { Modal } from '../../../components/ui/Modal'
import { Popover } from '../../../components/ui/Popover'
import { addSavedView, removeSavedView, sameParams, SavedView, updateSavedView, useSavedViews } from './savedViews'

/**
 * 'View': the saved views of /applications. Picking one opens its filters, sort, grouping and layout; the open one is
 * ticked. 'Lưu view hiện tại' names what is on screen now; a pinned view also shows in the sidebar. Views live on
 * this device.
 */
export function SavedViewsMenu({ params, onApply, toast }: { params: string; onApply: (view: SavedView) => void; toast: ToastFn }) {
  const views = useSavedViews()
  const [saving, setSaving] = useState(false)
  const active = views.find(view => sameParams(view.params, params))

  const remove = (view: SavedView) => {
    const restore = removeSavedView(view.id)
    toast(`Đã xóa view “${view.name}”`, { actionLabel: 'Hoàn tác', onAction: restore })
  }

  return <>
    <Popover
      label="View đã lưu"
      triggerClassName={`select-control saved-views-trigger ${active ? 'active' : ''}`}
      panelClassName="saved-views-menu"
      trigger={<>
        <Bookmark size={16} aria-hidden="true" />
        <span className="saved-views-trigger-label">{active ? active.name : 'View'}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </>}
    >{close => <>
      {views.length > 0
        ? <ul className="saved-views-list">
          {views.map(view => <li key={view.id} className={`saved-view ${view === active ? 'active' : ''}`}>
            <button type="button" className="saved-view-open" aria-current={view === active ? 'true' : undefined} onClick={() => { onApply(view); close() }}>
              <span className="saved-view-check" aria-hidden="true">{view === active && <Check size={14} />}</span>
              <span className="saved-view-name">{view.name}</span>
            </button>
            <button
              type="button"
              className="icon-button"
              aria-pressed={view.pinned}
              aria-label={view.pinned ? `Bỏ ghim “${view.name}” khỏi thanh bên` : `Ghim “${view.name}” lên thanh bên`}
              title={view.pinned ? 'Bỏ ghim khỏi thanh bên' : 'Ghim lên thanh bên'}
              onClick={() => updateSavedView(view.id, { pinned: !view.pinned })}
            >{view.pinned ? <PinOff size={15} aria-hidden="true" /> : <Pin size={15} aria-hidden="true" />}</button>
            <button type="button" className="icon-button delete" aria-label={`Xóa view “${view.name}”`} title="Xóa view" onClick={() => remove(view)}>
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </li>)}
        </ul>
        : <p className="saved-views-empty">Chưa có view nào. Lọc và sắp xếp như ý, rồi lưu lại để mở lại trong một chạm.</p>}
      <div className="saved-views-footer">
        {active
          ? <p className="saved-views-note">Đang mở “{active.name}”.</p>
          : <button type="button" className="menu-item" onClick={() => { close(); setSaving(true) }}>
            <BookmarkPlus size={16} aria-hidden="true" /><span className="menu-item-label">Lưu view hiện tại…</span>
          </button>}
      </div>
    </>}</Popover>
    {saving && <SaveViewModal
      onClose={() => setSaving(false)}
      onSave={(name, pinned) => {
        addSavedView(name, params, pinned)
        setSaving(false)
        toast(pinned ? `Đã lưu view “${name}” và ghim lên thanh bên` : `Đã lưu view “${name}”`)
      }}
    />}
  </>
}

function SaveViewModal({ onClose, onSave }: { onClose: () => void; onSave: (name: string, pinned: boolean) => void }) {
  const [name, setName] = useState('')
  const [pinned, setPinned] = useState(true)
  const [error, setError] = useState('')
  const submit = () => {
    if (!name.trim()) { setError('Hãy đặt tên cho view'); return }
    onSave(name.trim(), pinned)
  }
  return <Modal
    title="Lưu view"
    description="Giữ bộ lọc, cách sắp xếp, nhóm và bố cục đang dùng để mở lại sau."
    onClose={onClose}
    onSubmit={submit}
    dirty={!!name}
    footer={<>
      <Button onClick={onClose}>Hủy</Button>
      <Button variant="primary" type="submit">Lưu view</Button>
    </>}
  >
    <Field label="Tên view" required error={error}>
      <input value={name} maxLength={40} placeholder="Ví dụ: Đang phỏng vấn" onChange={event => { setName(event.target.value); setError('') }} />
    </Field>
    <label className="check-field">
      <input type="checkbox" checked={pinned} onChange={event => setPinned(event.target.checked)} />
      <span>Ghim lên thanh bên</span>
    </label>
  </Modal>
}
