import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'danger'
export type ButtonSize = 'sm' | 'md'

/**
 * The class list of a button: one of four variants (primary = the page's main action, in the brand teal; secondary =
 * outlined; subtle = text only, for inline and low-priority actions; danger = destructive), 36px tall, or 32px with
 * `sm`. Use it directly on a link that should look like a button.
 */
export function buttonClass(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md', className?: string) {
  return ['btn', `btn-${variant}`, size === 'sm' && 'btn-sm', className].filter(Boolean).join(' ')
}

/** A plain `type="button"` unless told otherwise, so a button inside a form never submits it by accident. */
export function Button({ variant = 'secondary', size = 'md', className, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />
}
