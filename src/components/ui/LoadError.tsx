import { AlertCircle, LoaderCircle, RotateCw } from 'lucide-react'
import { buttonClass } from './Button'

/** An in-page note that something failed to load, with a 'Thử lại' button that spins while the retry runs. */
export function LoadError({ message, onRetry, retrying = false, className = '' }: {
  message: string
  onRetry: () => void
  retrying?: boolean
  className?: string
}) {
  return <div className={`load-error ${className}`} role="alert">
    <AlertCircle size={17} aria-hidden="true" className="load-error-icon" />
    <span>{message}</span>
    <button type="button" className={buttonClass('secondary', 'sm')} onClick={onRetry} disabled={retrying} aria-busy={retrying}>
      {retrying ? <LoaderCircle size={15} aria-hidden="true" className="spin" /> : <RotateCw size={15} aria-hidden="true" />}
      {retrying ? 'Đang thử lại' : 'Thử lại'}
    </button>
  </div>
}
