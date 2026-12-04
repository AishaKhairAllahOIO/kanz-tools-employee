import { BellIcon } from '@/shared/components/Icons'

import type { PushState } from '../hooks/usePush'

/**
 * A slim strip at the top of the panel asking to turn on alerts for this device.
 *
 * Shown only when push can work and has not been answered yet. Once allowed there is
 * nothing to show; once blocked the browser will not ask again, so the strip explains
 * where to change it instead of offering a button that does nothing.
 */
export function PushPrompt({ push }: { push: PushState }) {
  if (push.support !== 'ready' || push.permission === 'granted') return null

  if (push.permission === 'denied') {
    return (
      <p className="border-b border-border bg-surface/60 px-4 py-2.5 text-xs text-muted">
        تنبيهات الجهاز مغلقة. فعّلها من إعدادات الموقع في المتصفح لتصلك المهام الجديدة فوراً.
      </p>
    )
  }

  return (
    <div className="flex items-center gap-3 border-b border-border bg-primary-soft/50 px-4 py-2.5">
      <BellIcon className="size-4 shrink-0 text-primary" />
      <p className="min-w-0 flex-1 text-xs text-secondary">
        {push.failed ? 'تعذّر التفعيل، حاول مرة أخرى.' : 'استلم المهام الجديدة فوراً حتى والتطبيق مغلق.'}
      </p>
      <button
        type="button"
        onClick={push.enable}
        disabled={push.isEnabling}
        className="min-h-9 shrink-0 rounded-lg bg-primary px-3 text-xs font-bold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {push.isEnabling ? 'جارٍ التفعيل…' : 'تفعيل'}
      </button>
    </div>
  )
}
