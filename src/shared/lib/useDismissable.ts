import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * Close a popover on Escape or on a press anywhere outside it.
 *
 * Shared by the account menu and the notifications panel, which would otherwise each
 * carry the same two listeners. Listeners exist only while the popover is open.
 */
export function useDismissable<T extends HTMLElement>(
  isOpen: boolean,
  onClose: () => void,
): RefObject<T | null> {
  const containerRef = useRef<T>(null)

  useEffect(() => {
    if (!isOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [isOpen, onClose])

  return containerRef
}
