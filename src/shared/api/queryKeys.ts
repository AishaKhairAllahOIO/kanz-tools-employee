/**
 * The central React Query key factory — EMP-0.
 *
 * Rule: no literal query key anywhere in the application. Every key comes from here,
 * so that prefix invalidation stays predictable (invalidating ['orders'] also
 * refreshes ['orders','detail',id]).
 *
 * Keys are namespaced by product area. They describe what the *frontend* caches and
 * are not a statement about backend endpoints, which are
 * TBD — API contract not available yet.
 *
 * Each namespace is filled in by its owning spec:
 *   session -> EMP-1    profile -> EMP-5    orders -> EMP-2 / EMP-3
 */
export const queryKeys = {
  session: {
    all: ['session'] as const,
  },
  profile: {
    all: ['profile'] as const,
  },
  orders: {
    all: ['orders'] as const,
  },
} as const

// TODO(EMP-1..EMP-5): extend each namespace with its concrete keys, e.g.
//   orders.list(filters) -> [...queryKeys.orders.all, 'list', filters] as const
//   orders.detail(id)    -> [...queryKeys.orders.all, 'detail', id] as const
// Added alongside the hooks that consume them, once the endpoints are confirmed.
