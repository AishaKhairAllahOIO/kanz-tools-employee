import { MoonIcon, SunIcon } from '@/shared/components/Icons'
import { useTheme } from '@/shared/lib/theme'

/**
 * Switches between the light and dark theme.
 *
 * Styled like the bell beside it (a translucent disc for the navy app bar). It shows
 * the theme you would switch TO, which is what the icon of a switch usually says, and
 * the label names the action rather than the state.
 */
export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
      className="flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
