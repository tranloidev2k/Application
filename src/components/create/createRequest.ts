'use client'

import { useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

/**
 * One way to start creating something from anywhere (the 'Tạo' menu, the command menu, the C key).
 * A page that can create a kind in place registers a handler with useCreateHandler; when none is registered,
 * requestCreate navigates to a page that can, with `?create=<kind>`, and that page runs its handler once on arrival.
 */
export type CreateKind = 'application' | 'task' | 'interview'

const handlers = new Map<CreateKind, () => void>()

/** Where a kind is created when the current page cannot do it in place. An interview needs an application first. */
const FALLBACK: Record<Exclude<CreateKind, 'interview'>, string> = {
  application: '/applications/new',
  task: '/tasks?create=task',
}

/** Runs the current page's handler for `kind`. Returns false for an interview with no handler (the caller picks an application). */
export function requestCreate(kind: CreateKind, navigate: (href: string) => void): boolean {
  const handler = handlers.get(kind)
  if (handler) { handler(); return true }
  if (kind === 'interview') return false
  navigate(FALLBACK[kind])
  return true
}

/** The path that opens a new interview on an application's page. */
export const interviewHref = (applicationId: string) => `/applications/${applicationId}?create=interview`

/** Lets this page create `kind` in place, and runs the handler once when the page was opened with `?create=<kind>`. */
export function useCreateHandler(kind: CreateKind, handler: () => void) {
  const latest = useRef(handler)
  useEffect(() => { latest.current = handler })
  useEffect(() => {
    const run = () => latest.current()
    handlers.set(kind, run)
    return () => { if (handlers.get(kind) === run) handlers.delete(kind) }
  }, [kind])

  const params = useSearchParams()
  const router = useRouter()
  const requested = params.get('create') === kind
  useEffect(() => {
    if (!requested) return
    const url = new URL(window.location.href)
    url.searchParams.delete('create')
    router.replace(url.pathname + url.search, { scroll: false })
    latest.current()
  }, [requested, router])
}
