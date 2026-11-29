# EMP-0 · Foundation: implementation spec

**Status:** ✅ Implemented
**Depends on:** nothing
**Blocks:** every other spec

---

## Goal

Put the frontend foundation in place — dependencies, layer structure, build configuration, routing, React Query and the Axios client — so that feature work can start the moment the backend contract arrives. **No product behavior is implemented.**

## Scope

Infrastructure and documentation only. No business feature, no API call, no mock data.

---

## 1. Approved dependencies

Installed with **npm** (the existing package manager; `package-lock.json` is the only lockfile). No `--force`, no `--legacy-peer-deps`, no unrelated upgrades.

### Runtime

| Package | Version | Purpose |
|---|---|---|
| `react-router-dom` | ^7.18.7 | Routing, nested layouts, route error elements |
| `@tanstack/react-query` | ^5.108.4 | Server state: caching, loading/error, invalidation |
| `axios` | ^1.21.1 | HTTP client with one shared instance |
| `zustand` | ^5.1.0 | Small global client state (session — EMP-1) |
| `react-hook-form` | ^7.92.0 | Form state and submission |
| `zod` | ^4.6.7 | Schemas, inferred types, validation messages |
| `@hookform/resolvers` | ^7.0.9 | Bridges Zod into React Hook Form |

### Development

| Package | Version | Purpose |
|---|---|---|
| `tailwindcss` | ^4.3.5 | The selected UI solution |
| `@tailwindcss/vite` | ^4.3.5 | Tailwind v4 Vite plugin |

### Compatibility verified before install

- Installed toolchain: **Vite 8.3.8 · React 19.3.1 · TypeScript 6.0.3 · npm 11.17.0**
- `@tailwindcss/vite@4.3.5` declares `vite: ^5.2 || ^6 || ^7 || ^8` → Vite 8 supported
- `@hookform/resolvers@7` declares `zod: ^3.25 || ^4` and `react-hook-form: ^7.55` → satisfied
- `@tanstack/react-query@5` declares `react: ^18 || ^19` → satisfied
- `npm install` reported **0 vulnerabilities** and required no overrides

**Not installed, by decision:** Material UI, Chakra UI, shadcn/ui, or any other component library. Tailwind CSS is the chosen solution.

---

## 2. TypeScript strict mode

`tsconfig.app.json`:

- `"strict": true` added (it was absent).
- All other compiler options preserved exactly.
- `"baseUrl"` was **deliberately not added**: TypeScript 6 reports `TS5101` for it, and `paths` resolves relative to the tsconfig without it. This was found by the build and fixed, not worked around with `ignoreDeprecations`.
- `any` is a lint error (see §9).

## 3. Path alias

`@/*` → `src/*`, configured in **both** places, which must stay in sync:

| File | Mechanism |
|---|---|
| `tsconfig.app.json` | `compilerOptions.paths` |
| `vite.config.ts` | `resolve.alias` via `fileURLToPath(new URL('./src', import.meta.url))` |

Usage rule: `@/` across layers, relative imports inside a feature.

## 4. Tailwind CSS setup

- `@tailwindcss/vite` added to the Vite plugin list, alongside the existing React plugin. The rest of the Vite config is preserved.
- Global stylesheet at `src/shared/styles/global.css`, imported once from `src/app/main.tsx`.
- Contents are deliberately minimal: `@import 'tailwindcss'`, an empty `@theme` block for tokens, a short base layer (`min-h-dvh`, text color, a visible `:focus-visible` ring), and a `prefers-reduced-motion` block.
- **No product design system, no brand palette, no business UI components.** Tokens are added when design answers D1–D5.
- No `tailwind.config.js` — Tailwind v4 is configured in CSS.

## 5. App and provider composition

```
src/app/main.tsx
  └─ imports @/shared/styles/global.css
  └─ <StrictMode>
       └─ <App>                                  src/app/App.tsx
            └─ <AppProviders>                    src/app/providers/AppProviders.tsx
                 └─ <QueryClientProvider>
                      └─ <RouterProvider>        src/app/router/router.tsx
                           └─ <RootLayout>       src/app/components/RootLayout.tsx
                                └─ <Suspense fallback={<LoadingScreen/>}>
                                     └─ <Outlet/>
```

`main.tsx` throws a clear error if `#root` is missing, rather than using a non-null assertion.

**Not in the tree:** auth bootstrap, session provider, toast provider. Each arrives with its own spec.

## 6. Router foundation

`createBrowserRouter` + `RouterProvider` (React Router 7).

| Route | Element | Note |
|---|---|---|
| `/` | `RootLayout` + `errorElement: <RouteError/>` | Suspense boundary lives here |
| `/` index | `FoundationPlaceholder` | ⚠️ **TEMPORARY — must be removed in EMP-1** |
| feature routes | `...authRoutes`, `...ordersRoutes`, `...profileRoutes` | All three arrays are **empty** at EMP-0 |
| `*` | `NotFoundPage` | Catch-all 404 |

- `RouteError` distinguishes a stale-chunk failure after a deploy (offers Reload) from a route error response.
- `shared/lib/lazyPage.ts` provides `React.lazy` for named exports plus `.preload()`, ready for the first real page.
- Typed paths in `shared/config/paths.ts`. The `login` / `orders` / `orderDetails` / `profile` constants exist per the approved route plan but **no route resolves to them yet**.

**No fake Login, Orders or Profile page was created.** `FoundationPlaceholder` is labelled as temporary in its own source comment, on screen, and here.

## 7. React Query setup

`shared/api/queryClient.ts` — one `QueryClient`:

| Default | Value | Reason |
|---|---|---|
| `staleTime` | 30 s | Lists go stale quickly; per-query overrides raise it |
| `refetchOnWindowFocus` | `false` | Field users are on mobile data |
| query `retry` | 5xx and network only, max 2 | Never auto-retry a 4xx |
| mutation `retry` | `false` | Retrying a mutation risks doing it twice |

`shared/api/queryKeys.ts` — the central key factory, with three empty namespaces (`session`, `profile`, `orders`). **No queries or mutations exist**, because there is no contract.

## 8. Axios foundation

`shared/api/client.ts` — one instance: `baseURL` from `shared/config/env.ts` (`VITE_API_BASE_URL`, default `/api`), `timeout: 15000`, `Accept: application/json`.

**Deliberately absent:** every endpoint function, any Authorization interceptor, any 401 handling, any token read. Marked `TODO(EMP-1)`.

`shared/api/errors.ts` — normalization that assumes **no response body shape**:

- `getErrorStatus`, `isNetworkError`, `isTimeoutError`, `isCanceledError`
- `normalizeApiError(error): NormalizedApiError` → `{ kind, status?, message, retryable, cause }`
- Messages are derived **from the HTTP status only**. No server `message` is surfaced and no validation-detail array is parsed, because the envelope is `TBD — API contract not available yet` (Q10). `getApiError` and `getFieldErrors` arrive in EMP-1.

## 9. Layer-boundary rules

`eslint.config.js` now enforces `app → features → shared` with `no-restricted-imports`:

| Layer | Forbidden |
|---|---|
| `src/app/**` | `@/features/*/*` (deep imports into feature internals) |
| `src/features/**` | `@/app/**`, `@/features/*/*`, relative climbs out of the layer |
| `src/shared/**` | `@/app/**`, `@/features/**`, relative climbs out of the layer |

`@typescript-eslint/no-explicit-any` raised to `error`.

**Verified, not assumed:** probe files importing `@/features/orders` from `shared` and `@/features/orders/routes` from `app` were both rejected by ESLint, then deleted.

## 10. Zustand

**No store was created.** A session store is the only planned global state, and its shape depends on the unknown auth contract. Creating one now would mean inventing a token or user shape. Documented here; implemented in EMP-1.

## 11. Files created

| Path | What |
|---|---|
| `src/app/main.tsx` | Entry; imports the global stylesheet |
| `src/app/App.tsx` | Composition root |
| `src/app/providers/AppProviders.tsx` | Provider tree (React Query) |
| `src/app/router/router.tsx` | Route composition |
| `src/app/components/RootLayout.tsx` | Root layout + Suspense |
| `src/app/components/NotFoundPage.tsx` | 404 |
| `src/app/components/RouteError.tsx` | Route error element |
| `src/app/components/FoundationPlaceholder.tsx` | ⚠️ temporary; remove in EMP-1 |
| `src/features/{auth,orders,profile}/routes.ts` | Empty `RouteObject[]` |
| `src/features/{auth,orders,profile}/index.ts` | Public APIs |
| `src/shared/api/{client,errors,queryClient,queryKeys}.ts` | API foundation |
| `src/shared/config/{env,paths}.ts` | Typed config and route paths |
| `src/shared/lib/lazyPage.ts` | Lazy page helper with preload |
| `src/shared/components/{LoadingScreen,ErrorState,EmptyState}.tsx` | Generic UI states |
| `src/shared/styles/global.css` | Tailwind entry + base layer |

**Modified:** `package.json`, `package-lock.json`, `tsconfig.app.json`, `vite.config.ts`, `eslint.config.js`, `index.html`.

**Deleted (Vite starter):** `src/App.tsx`, `src/App.css`, `src/main.tsx`, `src/index.css`, `src/assets/*`, `public/icons.svg`.

**Not created, deliberately:** `features/feedback` (ownership unresolved — Q7), `shared/stores`, `shared/types`, `shared/hooks`, `shared/layout`, `shared/theme`. Each is created by the spec that first genuinely needs it; an empty folder invites invented scope. Tailwind tokens live in `global.css`, so `shared/theme` may never be needed.

## 12. Verification

| Check | Result |
|---|---|
| `npm run build` | ✅ pass — 192 modules, 398 kB / 128 kB gzip |
| `npm run lint` | ✅ pass — 0 errors, 0 warnings |
| Layer rules actually reject violations | ✅ verified with throwaway probes |
| Single package manager / lockfile | ✅ npm, `package-lock.json` only |
| Tests | No test script exists. **None added** — tests arrive in EMP-6. |

## 13. Intentionally not implemented

Login · registration · auth API calls · token handling · auth interceptors · session store · orders · order details · status mutations · profile behavior · feedback · Dashboard · Client/User · products · categories · employee management · mock data · placeholder endpoints · app shell navigation · toast provider · tests.

## 14. Risks

| Risk | Note |
|---|---|
| `FoundationPlaceholder` is forgotten | It is labelled in three places and is the first task of EMP-1 |
| Alias defined in two files drifts | Both carry a cross-reference comment |
| Tailwind `@theme` is empty | Intentional until design answers D1–D5; tokens must not be invented per component |
| `VITE_API_BASE_URL` default `/api` is a guess | Harmless — no request is made yet. Confirmed by Q1. |

## 15. Open questions

Nothing blocks EMP-0; it is complete. Everything downstream is blocked on §12 of [EMPLOYER-FRONTEND-ARCHITECTURE.md](../../EMPLOYER-FRONTEND-ARCHITECTURE.md) — most urgently **Q2** (login fields), **Q6** (status transitions), **Q7** (feedback ownership), **Q10** (error envelope), and design **D1–D5**.
