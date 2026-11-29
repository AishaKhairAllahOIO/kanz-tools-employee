# Conventions — Kanz Tools Employee frontend

**Read this before implementing any spec.** It is the shortest document that keeps the codebase coherent.

Related: [AI-FRONTEND-ARCHITECTURE-GUIDE.md](../AI-FRONTEND-ARCHITECTURE-GUIDE.md) · [EMPLOYER-FRONTEND-ARCHITECTURE.md](../EMPLOYER-FRONTEND-ARCHITECTURE.md)

---

## 1. Scope of this repository

This repository is the **Employee** frontend only.

Out of scope, owned by other teams: Dashboard/Admin, Client/User app, landing page, product browsing, product details, cart, favorites, hired products, client management, employee management, categories.

**Never create a folder, route, type or component for an out-of-scope area**, not even as a placeholder.

## 2. Layers

```
app  →  features  →  shared
```

| Layer | Owns | May import | Must not import |
|---|---|---|---|
| `app` | Providers, router, root layout, 404, route error | `features` public APIs, `shared` | Feature internals |
| `features/<name>` | One product area end to end | `shared`, another feature's `index.ts` | `app`, another feature's internals |
| `shared` | Generic, product-agnostic infrastructure | `shared`, libraries | `features`, `app` |

Enforced by `no-restricted-imports` in `eslint.config.js`. **Do not weaken or disable those rules** — if a rule blocks you, the design is wrong, not the rule.

- Inside a feature: **relative** imports.
- Across layers: the **`@/`** alias.
- `shared` must never know what an order, a status or an employee is.

## 3. The data flow

```
component  →  feature hook  →  feature api function  →  shared/api/client
```

- **Components never import `apiClient`.** Only `features/<name>/api/*.ts` may.
- API functions have an explicit return type and unwrap any response envelope, so hooks receive domain objects.
- Hooks are the only place `useQuery` / `useMutation` appear.

## 4. No invented contracts

There is no backend API contract, no OpenAPI spec and no confirmed types.

- Never invent an endpoint path, payload field, response type, status value or auth behavior.
- Where backend information is missing, write exactly: `TBD — API contract not available yet.`
- **No mock data, no fake API functions, no placeholder business logic.** A feature that depends on an unanswered question is not started — the question is answered first.
- `shared/types/api.ts` is created in EMP-1, from the real contract. Until then it does not exist.

## 5. State ownership

| State | Home |
|---|---|
| Anything from the API | React Query |
| Small global client state (session only) | Zustand |
| Dialog open, menu anchor, edit mode | Local `useState` |
| Form values and errors | React Hook Form |
| Filters, search, selection, redirect target | URL |

- **Never copy query data into `useState` or a store.** Seed forms with `defaultValues` / `reset`.
- Persist the minimum, via `partialize`.
- The selected record id comes from the route param, never from state.

## 6. Query keys

Every key comes from `shared/api/queryKeys.ts`. **No literal query key anywhere.** Keys are tuples with `as const` so prefix invalidation works.

## 7. Routing

- `createBrowserRouter` in `app/router/router.tsx`. Only `app` builds the router.
- Each feature exports `RouteObject[]` from `routes.ts` through its `index.ts`.
- Pages are lazy, via `shared/lib/lazyPage.ts`. **Never re-export a page module from `index.ts`** — it lands in the main bundle.
- **No hard-coded route strings.** Import from `shared/config/paths.ts`.

## 8. Required UI states

Every data view implements all four:

| State | Requirement |
|---|---|
| Loading | Skeleton shaped like the result, not a bare spinner |
| Empty | `EmptyState` with a title and, where useful, an action |
| Error | `ErrorState` with normalized copy and **Retry** on 5xx/network only |
| Success | Explicit feedback after a mutation |

Render order: `error ? ErrorState : isPending ? Skeleton : isEmpty ? EmptyState : content`.

## 9. Errors

- All error inspection goes through `shared/api/errors.ts`. UI code never touches an `AxiosError`.
- Never auto-retry a 4xx.
- 401 on an auth endpoint → inline message. 401 elsewhere → the global expired-session flow.
- 403 → "no access" state; **do not sign the user out**.
- Never log a token, password or full auth response. Never put a token in a URL.

## 10. Forms

- React Hook Form + Zod via `@hookform/resolvers/zod`, `mode: 'onTouched'`, `noValidate` on the `<form>`.
- Always supply `defaultValues`.
- Disable submit while pending; duplicate submission must be impossible.
- Map server validation errors onto fields with `setError`; anything unmapped goes to a banner.
- Client validation is for feedback only. The server is authoritative.

## 11. Styling

- **Tailwind CSS v4 only.** No Material UI, Chakra, shadcn or any other component library.
- Design tokens live in the `@theme` block of `shared/styles/global.css`. No arbitrary hex values in components.
- **Mobile-first.** Test at 390 / 768 / 1024 / 1440 px. No horizontal overflow at any width.
- Touch targets ≥ 44×44 px (`min-h-11`).

## 12. Accessibility

- Semantic HTML; headings in order; every input has a label; every icon-only button has `aria-label`.
- Everything keyboard-operable; never remove a focus indicator without a replacement.
- Color is never the only indicator of status — pair it with text.
- Dialogs trap focus, close on Escape, and return focus to their trigger.

## 13. TypeScript

- `strict: true`. **`any` is a lint error** — narrow from `unknown`.
- `verbatimModuleSyntax` is on: use `import type` for type-only imports.
- No non-null assertions on values that can genuinely be absent — handle the absence.

## 14. Git

- One branch per spec: `feat/EMP-2-orders-list`.
- Conventional scoped commits: `feat(orders): order details page`.
- One PR per spec, with the acceptance criteria as a checklist.
- `npm run build` and `npm run lint` pass before review.
- Never commit a `.env` file, token or key.

## 15. Finishing a spec

- [ ] Every acceptance criterion checked individually
- [ ] All four UI states present
- [ ] No axios in a component, no literal query key, no hard-coded route, no `any`
- [ ] 390 px width clean; keyboard-only flow works
- [ ] Build and lint pass
- [ ] Deferred work marked `// TODO(EMP-n)` rather than built ahead
