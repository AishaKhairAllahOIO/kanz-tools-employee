/**
 * Full-screen loading indicator.
 * Generic infrastructure: it knows nothing about any product area.
 */
interface LoadingScreenProps {
  label?: string
}

export function LoadingScreen({ label = 'جارٍ التحميل…' }: LoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh w-full items-center justify-center p-6"
    >
      <span className="size-6 animate-spin rounded-full border-2 border-border border-t-primary" />
      <span className="sr-only">{label}</span>
    </div>
  )
}
