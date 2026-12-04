import { useSyncExternalStore } from 'react'

/**
 * Light / dark theme.
 *
 * The theme lives on `<html data-theme>`; the colours themselves are tokens (see
 * `app/styles/tokens.css`). The attribute is first set by a small script in
 * `index.html`, before the page paints, from the saved choice or else the system's.
 * This module changes it afterwards and remembers the choice.
 *
 * Reading goes through `useSyncExternalStore`, so every toggle on screen stays in step
 * without a provider.
 */
export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'kanz.theme'
/** The browser chrome colour, which follows the app bar. Mirrors the tokens. */
const CHROME_COLOR: Record<Theme, string> = { light: '#414066', dark: '#2a2950' }

const listeners = new Set<() => void>()

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', CHROME_COLOR[theme])
  // Storage can be unavailable (private mode); the theme still applies for the session.
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    /* ignore */
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useTheme(): { theme: Theme; toggle: () => void } {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => 'light' as Theme)
  return { theme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') }
}
