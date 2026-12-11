'use client'

import { useSyncExternalStore } from 'react'
import { uid } from '../../../utils/id'

/**
 * Saved views of /applications: a name and the page's params (filters, sort, grouping, list or board), kept in
 * localStorage on this device. A pinned view also shows under 'Đơn ứng tuyển' in the sidebar.
 */
export type SavedView = { id: string; name: string; params: string; pinned: boolean; createdAt: string }

const STORAGE_KEY = 'trackly-saved-views-v1'
const CHANGE_EVENT = 'trackly-saved-views-change'
/** Fired with the params to open when a saved view is picked while /applications is already open. */
export const APPLY_VIEW_EVENT = 'trackly:apply-view'

const EMPTY: SavedView[] = []
let cache: { raw: string | null; views: SavedView[] } = { raw: null, views: EMPTY }
// Fallback when storage is unavailable: views saved in this visit still show.
let memory: string | null = null

function readRaw() {
  try { return localStorage.getItem(STORAGE_KEY) } catch { return memory }
}

/** The stored list, parsed once per change so useSyncExternalStore gets the same array back between changes. */
export function readSavedViews(): SavedView[] {
  const raw = readRaw()
  if (raw === cache.raw) return cache.views
  let views: SavedView[]
  try {
    const parsed = raw ? JSON.parse(raw) as SavedView[] : []
    views = Array.isArray(parsed) ? parsed.filter(view => view && typeof view.id === 'string' && typeof view.name === 'string' && typeof view.params === 'string') : EMPTY
  } catch { views = EMPTY }
  cache = { raw, views }
  return views
}

function writeSavedViews(views: SavedView[]) {
  const raw = JSON.stringify(views)
  memory = raw
  try { localStorage.setItem(STORAGE_KEY, raw) } catch { /* storage unavailable: kept in memory for this visit */ }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener)
    window.removeEventListener('storage', listener)
  }
}

/** The saved views, live across tabs; empty during SSR and hydration. */
export const useSavedViews = () => useSyncExternalStore(subscribe, readSavedViews, () => EMPTY)

export function addSavedView(name: string, params: string, pinned: boolean) {
  const view: SavedView = { id: uid(), name: name.trim(), params, pinned, createdAt: new Date().toISOString() }
  writeSavedViews([...readSavedViews(), view])
  return view
}
export const updateSavedView = (id: string, patch: Partial<Pick<SavedView, 'name' | 'params' | 'pinned'>>) =>
  writeSavedViews(readSavedViews().map(view => view.id === id ? { ...view, ...patch } : view))
/** Removes a view and returns a function that puts it back where it was (for 'Hoàn tác'). */
export function removeSavedView(id: string) {
  const views = readSavedViews()
  const index = views.findIndex(view => view.id === id)
  if (index < 0) return () => {}
  const removed = views[index]
  writeSavedViews(views.filter(view => view.id !== id))
  return () => {
    const current = readSavedViews()
    if (current.some(view => view.id === removed.id)) return
    writeSavedViews([...current.slice(0, index), removed, ...current.slice(index)])
  }
}

/** Params compared without their order, so 'q=a&view=board' and 'view=board&q=a' are the same view. */
export const sameParams = (a: string, b: string) => {
  const sorted = (value: string) => { const params = new URLSearchParams(value); params.sort(); return params.toString() }
  return sorted(a) === sorted(b)
}

/* -- The params /applications shows right now, for the sidebar to mark the open view. null when it is not open. -- */
const PARAMS_EVENT = 'trackly-applications-params'
let currentParams: string | null = null
export function publishApplicationsParams(params: string | null) {
  if (params === currentParams) return
  currentParams = params
  window.dispatchEvent(new Event(PARAMS_EVENT))
}
function subscribeParams(listener: () => void) {
  window.addEventListener(PARAMS_EVENT, listener)
  return () => window.removeEventListener(PARAMS_EVENT, listener)
}
export const useApplicationsParams = () => useSyncExternalStore(subscribeParams, () => currentParams, () => null)

/** The link of a saved view; it always names its layout, so it opens the same way whatever was last used. */
export const viewHref = (params: string) => {
  const next = new URLSearchParams(params)
  if (!next.has('view')) next.set('view', 'list')
  return `/applications?${next}`
}

/** Opens a saved view: applied in place when /applications is open (no reload, scroll kept), else by navigating. */
export function openSavedView(params: string, navigate: (href: string) => void) {
  if (currentParams !== null) window.dispatchEvent(new CustomEvent(APPLY_VIEW_EVENT, { detail: params }))
  else navigate(viewHref(params))
}
