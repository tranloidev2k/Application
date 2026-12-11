'use client'

import { Monitor, Moon, Sun } from 'lucide-react'
import { useThemeChoice, type ThemeChoice } from './useThemeChoice'

const OPTIONS: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
  { value: 'system', label: 'Theo hệ thống', icon: Monitor },
]

/** Light, dark or follow the system: saved on this device. */
export function ThemeChoiceControl({ labelledBy }: { labelledBy: string }) {
  const { choice, setChoice } = useThemeChoice()
  return <div className="segmented theme-choice" role="group" aria-labelledby={labelledBy}>
    {OPTIONS.map(({ value, label, icon: Icon }) => <button key={value} type="button" aria-pressed={choice === value} onClick={() => setChoice(value)}>
      <Icon size={16} aria-hidden="true" />{label}
    </button>)}
  </div>
}
