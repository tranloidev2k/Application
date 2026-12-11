'use client'

import { Check, ChevronDown, Columns3, List, SlidersHorizontal } from 'lucide-react'
import { Popover } from '../../../components/ui/Popover'
import { GROUP_OPTIONS, GroupKey, SORT_OPTIONS, SortKey } from './applicationsQuery'
import { DEFAULT_FIELDS, DISPLAY_FIELD_OPTIONS, DisplayFields } from './displayFields'
import type { ApplicationsView } from './useApplicationsView'

const LAYOUTS = [
  { value: 'list', label: 'Danh sách', icon: List },
  { value: 'board', label: 'Bảng', icon: Columns3 },
] as const

/**
 * 'Hiển thị': one menu for how the applications are laid out (list or board), ordered, grouped (list only) and which
 * properties rows and cards show. Layout, sort and grouping are part of the URL and of a saved view; the properties
 * are a preference of this device.
 */
export function DisplayMenu({ view, onView, sort, onSort, group, onGroup, fields, onFields }: {
  view: ApplicationsView
  onView: (view: ApplicationsView) => void
  sort: SortKey
  onSort: (sort: SortKey) => void
  group: GroupKey
  onGroup: (group: GroupKey) => void
  fields: DisplayFields
  onFields: (fields: DisplayFields) => void
}) {
  const changed = sort !== 'updated' || group !== 'none' || Object.entries(fields).some(([key, shown]) => DEFAULT_FIELDS[key as keyof DisplayFields] !== shown)
  const ViewIcon = view === 'board' ? Columns3 : List
  return <Popover
    label="Tùy chọn hiển thị"
    triggerClassName={`select-control display-trigger ${changed ? 'active' : ''}`}
    panelClassName="display-menu"
    trigger={<>
      <ViewIcon size={16} aria-hidden="true" />
      <span className="display-trigger-label">Hiển thị</span>
      {changed && <span className="display-trigger-dot" aria-label="(đã tùy chỉnh)" />}
      <ChevronDown size={15} aria-hidden="true" />
    </>}
  >{() => <>
    <div className="display-section">
      <div className="segmented display-layout" role="group" aria-label="Bố cục">
        {LAYOUTS.map(({ value, label, icon: Icon }) => <button key={value} type="button" aria-pressed={view === value} onClick={() => onView(value)}>
          <Icon size={16} aria-hidden="true" />{label}
        </button>)}
      </div>
    </div>
    <div className="display-section display-rows">
      <label className="display-row">
        <span>Sắp xếp</span>
        <span className="select-control">
          <select value={sort} onChange={event => onSort(event.target.value as SortKey)}>
            {SORT_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </label>
      <label className="display-row">
        <span>Nhóm theo</span>
        <span className="select-control">
          <select value={view === 'board' ? 'status' : group} disabled={view === 'board'} aria-describedby={view === 'board' ? 'display-group-hint' : undefined} onChange={event => onGroup(event.target.value as GroupKey)}>
            {view === 'board'
              ? <option value="status">Trạng thái (cột)</option>
              : GROUP_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </label>
      {view === 'board' && <small id="display-group-hint" className="display-hint">Bảng luôn chia cột theo trạng thái.</small>}
    </div>
    <div className="display-section">
      <h3 className="display-heading">Thuộc tính hiển thị</h3>
      <div className="display-fields" role="group" aria-label="Thuộc tính hiển thị">
        {DISPLAY_FIELD_OPTIONS.map(option => <button
          key={option.value}
          type="button"
          className="chip display-field"
          aria-pressed={fields[option.value]}
          onClick={() => onFields({ ...fields, [option.value]: !fields[option.value] })}
        >{fields[option.value] && <Check size={13} aria-hidden="true" />}{option.label}</button>)}
      </div>
    </div>
    {changed && <div className="display-footer">
      <button type="button" className="display-reset" onClick={() => { onSort('updated'); onGroup('none'); onFields(DEFAULT_FIELDS) }}>
        <SlidersHorizontal size={14} aria-hidden="true" /> Đặt lại mặc định
      </button>
    </div>}
  </>}</Popover>
}
