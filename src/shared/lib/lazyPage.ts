import { lazy } from 'react'
import type { ComponentType, LazyExoticComponent } from 'react'

/**
 * Lazy-load a route-level page that uses a *named* export — EMP-0.
 *
 * Adds `.preload()` so navigation can warm the chunk on hover or focus.
 *
 * Usage (in a feature's routes.ts):
 *   const OrdersPage = lazyPage(() => import('./pages/OrdersPage'), (m) => m.OrdersPage)
 *
 * Never re-export the page module itself from a feature's index.ts — that pulls the
 * page into the main bundle and defeats code splitting. Export this wrapper instead.
 */
export type PreloadableComponent<P> = LazyExoticComponent<ComponentType<P>> & {
  preload: () => Promise<void>
}

export function lazyPage<M, P>(
  importModule: () => Promise<M>,
  pick: (module: M) => ComponentType<P>,
): PreloadableComponent<P> {
  const load = () => importModule().then((module) => ({ default: pick(module) }))

  const Component = lazy(load) as PreloadableComponent<P>
  Component.preload = () => load().then(() => undefined)

  return Component
}
