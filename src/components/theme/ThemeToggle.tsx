'use client'

import { Moon, Sun, SunMoon } from 'lucide-react'
import { useThemeChoice } from './useThemeChoice'

/** Sidebar footer switch between light and dark. Styled as a nav item so it lines up when the sidebar is collapsed. */
export function ThemeToggle({ collapsed }: { collapsed: boolean }) {
  const { resolved, setChoice } = useThemeChoice()
  const next = resolved === 'dark' ? 'light' : 'dark'
  const label = resolved ? (resolved === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối') : 'Đổi giao diện'
  const Icon = resolved === 'dark' ? Sun : resolved === 'light' ? Moon : SunMoon
  return <button type="button" className="nav-item theme-toggle" onClick={() => setChoice(next)} aria-label={label} title={collapsed ? label : undefined}>
    <Icon size={19} aria-hidden="true" />
    <span className="nav-label">{resolved === 'dark' ? 'Giao diện sáng' : resolved === 'light' ? 'Giao diện tối' : 'Giao diện'}</span>
  </button>
}
