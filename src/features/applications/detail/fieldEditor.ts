import type { Application } from '../../../types'

/** Fields of an application that the detail page edits in place. */
export type InlineField = 'location' | 'appliedAt' | 'deadlineAt' | 'source' | 'salaryText' | 'contactName' | 'contactEmail' | 'notes'
/** Saves one field ('' clears it); `label` names it in the toast. */
export type FieldEditor = (field: InlineField & keyof Application, label: string, value: string) => void
