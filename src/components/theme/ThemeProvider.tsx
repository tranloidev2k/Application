'use client'

import { ReactNode, useEffect } from 'react'
import { ThemeProvider as NextThemesProvider, useTheme } from 'next-themes'
import { THEME_COLORS, THEME_STORAGE_KEY } from './themeConfig'


/** Keeps every theme-color meta tag on the theme in use, so a theme picked by hand also recolours the browser bar. */
function ThemeColorSync() {
  const { resolvedTheme } = useTheme()
  useEffect(() => {
    if (resolvedTheme !== 'light' && resolvedTheme !== 'dark') return
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.setAttribute('content', THEME_COLORS[resolvedTheme]))
  }, [resolvedTheme])
  return null
}

/**
 * Light or dark on <html data-theme>, following the system until the person picks one. next-themes writes the
 * attribute from an inline script before the first paint, so a reload never flashes the other theme.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return <NextThemesProvider attribute="data-theme" defaultTheme="system" enableSystem storageKey={THEME_STORAGE_KEY} themes={['light', 'dark']} disableTransitionOnChange>
    <ThemeColorSync />
    {children}
  </NextThemesProvider>
}
