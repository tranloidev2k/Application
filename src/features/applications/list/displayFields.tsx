'use client'

import { createContext, useCallback, useContext, useSyncExternalStore } from 'react'

/** Properties the list rows and board cards can show or hide from the 'Hiển thị' menu. */
export type DisplayField = 'next' | 'timeline' | 'location' | 'updated'
export type DisplayFields = Record<DisplayField, boolean>

export const DISPLAY_FIELD_OPTIONS: { value: DisplayField; label: string }[] = [
  { value: 'next', label: 'Việc tiếp theo' },
  { value: 'timeline', label: 'Mốc thời gian' },
  { value: 'location', label: 'Địa điểm' },
  { value: 'updated', label: 'Lần cập nhật' },
]

export const DEFAULT_FIELDS: DisplayFields = { next: true, timeline: true, location: true, updated: true }

/** A personal preference of this device, like the list/board choice, so it is not part of the URL or a saved view. */
const STORAGE_KEY = 'trackly-applications-fields'
const CHANGE_EVENT = 'trackly-applications-fields-change'
let cache: { raw: string | null; fields: DisplayFields } = { raw: null, fields: DEFAULT_FIELDS }

function readFields(): DisplayFields {
  let raw: string | null = null
  try { raw = localStorage.getItem(STORAGE_KEY) } catch { /* storage unavailable: defaults */ }
  if (raw === cache.raw) return cache.fields
  let fields = DEFAULT_FIELDS
  try { fields = raw ? { ...DEFAULT_FIELDS, ...JSON.parse(raw) as Partial<DisplayFields> } : DEFAULT_FIELDS } catch { /* corrupt: defaults */ }
  cache = { raw, fields }
  return fields
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener)
    window.removeEventListener('storage', listener)
  }
}

/** The shown properties (defaults during SSR and hydration) and a setter that remembers them. */
export function useStoredDisplayFields() {
  const fields = useSyncExternalStore(subscribe, readFields, () => DEFAULT_FIELDS)
  const setFields = useCallback((next: DisplayFields) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* storage unavailable */ }
    cache = { raw: JSON.stringify(next), fields: next }
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }, [])
  return [fields, setFields] as const
}

/** Read by rows and cards, so the choice does not have to be passed through every list and board component. */
export const DisplayFieldsContext = createContext<DisplayFields>(DEFAULT_FIELDS)
export const useDisplayFields = () => useContext(DisplayFieldsContext)
