'use client'

import { KeyboardEvent, ReactNode, useId, useRef, useState } from 'react'
import { AlertCircle, Pencil, Plus } from 'lucide-react'

export type InlineEditType = 'text' | 'date' | 'email' | 'url' | 'textarea'

/**
 * A value that turns into its own input when clicked (or on Enter), the way issue fields edit in place: Enter (Ctrl/Cmd
 * +Enter in a text area) or leaving the field saves, Escape puts the old value back. An empty value shows a quiet
 * 'Thêm …' button instead of a dash. `validate` returns an error to keep the field open with that message; nothing is
 * saved while it is invalid. `onSave` gets the trimmed text ('' to clear) and is only called when it changed.
 */
export function InlineEdit({ label, value, display, type = 'text', placeholder, max, maxLength = 200, validate, onSave, className = '', autoEdit = false }: {
  /** The field's name, for the input's label and the empty state ('Thêm hạn nộp'). */
  label: string
  value?: string
  /** How the saved value reads (a formatted date, a link); defaults to the value itself. */
  display?: ReactNode
  type?: InlineEditType
  placeholder?: string
  /** For dates: the latest allowed ('yyyy-MM-dd'). */
  max?: string
  maxLength?: number
  validate?: (value: string) => string | undefined
  onSave: (value: string) => void
  className?: string
  /** Opens already editing (a field just picked from 'Thêm thông tin'). */
  autoEdit?: boolean
}) {
  const [editing, setEditing] = useState(autoEdit)
  const [draft, setDraft] = useState(autoEdit ? value ?? '' : '')
  const [error, setError] = useState<string>()
  const inputId = useId()
  const errorId = `${inputId}-error`
  const viewRef = useRef<HTMLButtonElement>(null)
  // Escape and a save both end editing; the blur that follows must not save a second time (or save after Escape).
  const doneRef = useRef(false)
  const current = value ?? ''

  const start = () => {
    doneRef.current = false
    setDraft(current)
    setError(undefined)
    setEditing(true)
  }
  const finish = () => {
    doneRef.current = true
    setEditing(false)
    setError(undefined)
    // Back to the value, so the keyboard user stays where they were.
    window.requestAnimationFrame(() => viewRef.current?.focus())
  }
  const commit = () => {
    if (doneRef.current) return
    const next = draft.trim()
    const problem = validate?.(next)
    if (problem) { setError(problem); return }
    finish()
    if (next !== current.trim()) onSave(next)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      finish()
      return
    }
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    if (type === 'textarea' && !(event.ctrlKey || event.metaKey)) return
    event.preventDefault()
    commit()
  }

  if (!editing) {
    const empty = !current.trim()
    return <button
      ref={viewRef}
      type="button"
      className={`inline-edit-view ${empty ? 'empty' : ''} ${type === 'textarea' ? 'multiline' : ''} ${className}`.trim()}
      onClick={start}
      aria-label={empty ? `Thêm ${label.toLowerCase()}` : `${label}: ${current}. Bấm để sửa`}
      title={empty ? undefined : 'Bấm để sửa'}
    >
      {empty
        ? <span className="inline-edit-add"><Plus size={14} aria-hidden="true" />Thêm</span>
        : <span className="inline-edit-value">{display ?? current}</span>}
      {!empty && <Pencil size={13} className="inline-edit-pencil" aria-hidden="true" />}
    </button>
  }

  const common = {
    id: inputId,
    className: `inline-edit-input ${className}`.trim(),
    value: draft,
    autoFocus: true,
    'aria-label': label,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
    placeholder,
    onChange: (event: { target: { value: string } }) => { setDraft(event.target.value); setError(undefined) },
    onBlur: commit,
    onKeyDown,
  }
  return <span className="inline-edit-field">
    {type === 'textarea'
      ? <textarea {...common} rows={4} maxLength={2000} />
      : <input {...common} type={type === 'url' ? 'url' : type} max={max} maxLength={type === 'date' ? undefined : maxLength} onFocus={event => { if (type !== 'date') event.currentTarget.select() }} />}
    {error
      ? <em id={errorId} className="inline-edit-error"><AlertCircle size={13} aria-hidden="true" />{error}</em>
      : <small className="inline-edit-hint">{type === 'textarea' ? 'Ctrl+Enter để lưu, Esc để hủy' : 'Enter để lưu, Esc để hủy'}</small>}
  </span>
}
