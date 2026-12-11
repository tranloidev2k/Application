'use client'

import { useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'

export type ThemeChoice = 'light' | 'dark' | 'system'

const subscribe = () => () => {}

/**
 * The saved theme choice and the theme actually shown. Both are unknown during SSR (the choice lives in
 * localStorage), so they read as undefined until the component has mounted on the client.
 */
export function useThemeChoice() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(subscribe, () => true, () => false)
  return {
    choice: mounted ? (theme as ThemeChoice | undefined) : undefined,
    resolved: mounted ? (resolvedTheme as 'light' | 'dark' | undefined) : undefined,
    setChoice: (choice: ThemeChoice) => setTheme(choice),
  }
}
