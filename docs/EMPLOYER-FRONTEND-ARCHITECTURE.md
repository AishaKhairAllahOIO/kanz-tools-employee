# Kanz Tools — Employee Frontend Architecture

**Repository:** `kanz-tools-employee`
**Scope:** Employee application only
**Current phase:** **EMP-1 Authentication — implemented.** Auth is the only product feature built.
**UI solution:** **Tailwind CSS v4**, Arabic copy, `dir="rtl"`. No Material UI, Chakra, shadcn or any other component library.
**API contract:** **`Kanz-Tools-Frontend-Swagger-v1.1.yaml`** (repo root), base path `/api/v1`. It is the only source of truth; no backend repository has been accessed. It covers Auth in full. Everything outside Auth remains unimplemented here.
**Last updated:** 2026-11-29
**Companion documents:** [AI-FRONTEND-ARCHITECTURE-GUIDE.md](./AI-FRONTEND-ARCHITECTURE-GUIDE.md) · [implementation-specs/CONVENTIONS.md](./implementation-specs/CONVENTIONS.md) · [EMPLOYEE-AUTH-API.md](./EMPLOYEE-AUTH-API.md)

> **⚠️ Sections written before the Swagger arrived are partly outdated.** §9 (route map), §11 (API information) and §13 (data models) describe an **orders** model; the contract instead models the employee's work as **Delivery Tasks**. Those sections are left as-is because re-planning EMP-2…EMP-5 is not part of EMP-1 — treat them as superseded by the Swagger wherever they disagree. §10 below **has** been corrected.

> **Terminology:** the team calls this application **Employee**. The planning images label the same actor "EMPLOYER". They are the same person — the field agent who carries out an assigned rental order. This document uses *employee* throughout; quotes from the images keep their original wording.

---

## 0. How to read this document

Every factual claim carries a label:

| Label | Meaning |
|---|---|
| **[Known]** | Stated in the supplied planning images, or verified in this repository. |
| **[Assumed]** | A reasonable default chosen so planning can proceed. Must be confirmed before it becomes code. |
| **[TBD]** | Genuinely unknown. Requires an answer from the backend or design team. Listed in §12. |

**Rule for this repository: no endpoint path, payload field, or status value is written into code until it is [Known].** Where this document shows a request or response shape, it is a *placeholder for discussion*, never a contract.

### Current repository state [Known — after EMP-0, verified 2026-11-26]

| Item | State |
|---|---|
| Toolchain | Vite 8.3.8 · React 19.3.1 · TypeScript 6.0.3 · npm 11.17.0 |
| Runtime dependencies | react, react-dom, react-router-dom, @tanstack/react-query, axios, zustand, react-hook-form, zod, @hookform/resolvers |
| UI | Tailwind CSS v4 via `@tailwindcss/vite`. **No component library.** |
| `src/` contents | `app/`, `features/{auth,orders,profile}/`, `shared/` — the Vite starter has been removed |
| Path alias (`@/`) | ✅ configured in `vite.config.ts` and `tsconfig.app.json` |
| `strict: true` | ✅ enabled in `tsconfig.app.json` |
| Layer-boundary lint rule | ✅ `no-restricted-imports` in `eslint.config.js`, verified to reject violations |
| `.env*` files | None exist. `VITE_API_BASE_URL` falls back to `/api`. |
| API contract / types | **None.** `shared/types/api.ts` is created in EMP-1, from the real contract. |
| Product features | **None.** No query, mutation, endpoint function, store or mock exists. |
| Git | Branch `main`, remote `kanz-tools-employee` |

**The Dashboard and Client applications are not in this repository.** No source file here is shared with another team today. See §15 for what "shared" actually means in this setup.

---

## 1. Employee frontend product summary

Kanz Tools is a tool-rental platform. Three separate frontend applications consume one backend API:

| Application | Owner | Purpose |
|---|---|---|
| Client / User app | Another team | Browse tools, rent, pay, track hired products |
| Dashboard (Admin) | Another team | Manage products, categories, clients, employees, orders |
| **Employee app** | **This repository** | **Execute assigned rental orders in the field** |

The Employee application is a **narrow operational tool, not a storefront.** An employee does not browse products, set prices, or manage customers. An employee signs in, sees the orders assigned to them, opens one, reviews what has to be delivered or collected, and moves the order to its next status. It is the hand-off layer between what the Dashboard assigns and what the Client receives.

Design implications that follow from this:

- **Mobile-first.** The primary device is a phone in the field, often on a poor connection. Desktop is secondary. [Assumed — D2]
- **Small surface.** Four routes, one primary workflow. There is no reason for a complex shell.
- **Status transitions are the product.** The single highest-value interaction is the action that advances an order's status. It must be unmistakable, confirmable, and safe to retry.
- **Failure and offline states matter more than usual**, because the user is away from a desk when a request fails.

---

## 2. Employee target user

**Who:** A delivery / handover agent employed or contracted by Kanz Tools, assigned specific rental orders by an administrator in the Dashboard.

**Context of use:** On a mobile phone, outdoors, frequently one-handed, in variable light, on mobile data. Often standing in front of the client while using the app.

**What they need from the app, in priority order:**

1. "Which orders are mine right now, and what is their status?"
2. "What exactly am I delivering or collecting for this order, and where?"
3. "I have completed the handover — record it."
4. "What was the money on this order: price, insurance, extra charges?"
5. "Leave feedback about the service." *(conditional — see §5.4)*

**What they explicitly do not do:** create orders, choose products, price anything, manage clients, or see other employees' work.

---

## 3. Employee main user flow

The flow confirmed by the planning images, with unknowns marked:

```
  Login  (name + phone? or username + password?)        [TBD — Q2]
      |
      v
  Orders list   <- default landing route                [Assumed — D6]
      |   card: price . location . client name . status
      v
  Order details
      |   ordered products . price . insurance . extra price
      |   location / map                                [Known from image; provider TBD — Q9]
      |   status: pending / sended / recived            [Known — spelling per image]
      v
  Allowed status action
      |   image states: "if (sended) button reviewed => make status recived"
      |   -> does the employee ever set 'sended'?       [TBD — Q6]
      v
  Service feedback / rating (1-5 stars + text)          [TBD — ownership unclear, §5.4 / Q7]
      |
      v
  Back to orders list (list refreshed)

  Profile — reachable at any time from the app shell
      view:  name . phone . image? . location? . age?   [Known from image; API support TBD — Q4]
      edit:  name . phone (. image)
```

**Secondary flows:** session expiry → forced sign-out → return to login with the intended URL preserved; sign-out from the shell.

### The one ambiguity that shapes the whole app

The two planning images disagree about who owns the rating:

- Image 1 lists "Rate the Service ⭐⭐⭐" under **EMPLOYERS**.
- Image 2 lists a "rate service page" under the **USER APPLICATION** order flow, and gives Employees only login / orders / order details / profile.
- Image 2's Dashboard section lists "feed backs: list of feedback cards (**user** name, phone, feedback)" — "user name" suggests feedback is authored by clients.

Two readings are possible: the employee rates the *client or the job*, or the image-1 line is a mis-filed copy of the client's rating feature. **This must be resolved before any feedback code is written** (Q7). Until it is, this architecture treats feedback as deferred and reserves no route for it.

---

## 4. Employee MVP scope

The MVP is complete when an employee can sign in, see their assigned orders, open one, and advance its status — reliably, on a phone.

### In the MVP

- [ ] Application foundation: layers, path alias, strict TS, lint boundaries, providers, theme, router
- [ ] Employee login + session persistence + authenticated request interceptor
- [ ] Route guards (`RequireAuth`, `PublicOnly`), session-expiry handling, sign-out
- [ ] Orders list with loading / empty / error / retry states
- [ ] Order details: ordered products, price, insurance, extra price, status, location
- [ ] The allowed status transition action, with confirmation and success feedback
- [ ] Employee profile: view and edit name + phone
- [ ] 404 page, route error boundary, mobile-first responsive layout

### Deferred past the MVP

- Profile image upload *(only if the API supports it — Q4)*
- Map rendering for the order location *(Q9)*
- Service feedback / rating *(Q7 — ownership unresolved)*
- Order list filtering by status, search, and pagination *(Q8)*
- Push or in-app notification of a newly assigned order
- Automated tests *(recommended — EMP-6)*

**Rule: the MVP core flow is finished before any deferred item starts.**

---

## 5. Features in scope

Four candidate features. Three are confirmed; one is conditional.

### 5.1 `features/auth` — Employee authentication

Owns the login page, the login form and its validation, the login API call, and the session store contract. Owns **nothing** about where guards sit in the router — guards are components it exports, mounted by `app`.

| Responsibility | Detail |
|---|---|
| Login page | Full-screen, outside the app shell |
| Login form | React Hook Form + Zod, `mode: 'onTouched'` |
| Credentials | **[TBD — Q2]** The image says "login: name, phone". That is unusual as a credential pair. Do not build until confirmed. |
| Session | Token + employee identity, persisted via Zustand `persist` + `partialize` |
| Guards | `RequireAuth` and `PublicOnly`, exported from the feature's public API |
| Bootstrap | On startup, if a token exists, re-validate it against the "current employee" endpoint **[TBD — Q3]** |
| Sign-out | Clear the session store **and** `queryClient.clear()`, then navigate to login |

A 401 from the login endpoint itself must show an inline "incorrect credentials" message and must **not** trigger the global expired-session flow. The axios interceptor exempts the login URL.

### 5.2 `features/profile` — Employee profile

| Responsibility | Detail |
|---|---|
| View | Name, phone, and — only if the API returns them — image, location, age |
| Edit | Name and phone, in a form using the same RHF + Zod pattern as login |
| Image | **[TBD — Q4]** Build only if the API documents an upload endpoint and content type |
| Location / age | **[TBD — Q4]** Render conditionally; never invent fields |

A dialog, a dedicated `/profile/edit` route, and an inline edit mode are all workable. **Recommended: inline edit mode on `/profile`** — fewer routes, better on mobile, no navigation for a two-field form.

### 5.3 `features/orders` — Employee orders *(the core feature)*

The largest feature and the only one with two route-level pages.

| Responsibility | Detail |
|---|---|
| Orders list | Card per order: price, location, client name *(if returned)*, status |
| Order details | Ordered products, price, insurance, extra price, status, location |
| Status action | The transition the API permits for the current status, behind a confirmation dialog |
| Status model | `pending` / `sended` / `recived` **[Known — exact wire values TBD, Q5]** |
| Location display | Text address in the MVP; a map only once the provider is chosen **[Q9]** |
| Filtering / pagination | Deferred; when added, filter and page live in the **URL** |

**The status transition is the feature's riskiest surface.** Requirements:

- The available action is derived from the order's current status **as returned by the server**, never from client-side guesswork about the workflow.
- The action is confirmed through the shared `ConfirmDialog` before firing.
- The button is disabled while the mutation is pending; double submission is impossible.
- **No optimistic update.** The server owns the transition and may reject it (wrong status, order reassigned, permission changed). Invalidate the order detail and the orders list on settle instead. A brief flicker is cheaper than an employee believing a handover was recorded when it was not.
- A `409` means someone else moved the order — show the server's message and refetch rather than retrying.

### 5.4 `features/feedback` — Service feedback *(CONDITIONAL — do not build yet)*

**Recommendation: do not create this folder during the MVP.**

Ownership is unresolved (§3). Beyond that, even if the Employee app does own a rating, it would be a single form submitted at the end of an order — which is a **component and a mutation hook inside `orders`**, not a feature with its own route, public API and boundary.

Decision rule, to be applied once Q7 is answered:

| Answer | Action |
|---|---|
| The employee does not rate | Delete this feature from the plan. No folder. |
| The employee rates a finished order, inline | Build it inside `features/orders` as `components/ServiceFeedbackForm.tsx` + `hooks/useSubmitFeedback.ts` |
| The employee has a standalone feedback area with its own route and history | Promote it to `features/feedback` with the full folder set |

Creating an empty `features/feedback/` folder now would be dead structure that invites someone to fill it with invented behavior.

---

## 6. Features explicitly out of scope

These belong to other teams. **Do not create folders, routes, types, API functions or components for any of them in this repository**, even as placeholders.

| Out of scope | Owning application |
|---|---|
| Admin dashboard, admin login, stats | Dashboard |
| Product CRUD, management product cards | Dashboard |
| Categories CRUD | Dashboard |
| Client management (table, details) | Dashboard |
| Employee management (CRUD table) | Dashboard |
| Admin management, soft-delete, super-admin | Dashboard |
| Dashboard feedback list | Dashboard |
| Order assignment to an employee | Dashboard |
| Client landing page | Client app |
| Product browsing, search, filters, availability | Client app |
| Product details, catalog, video | Client app |
| Cart, add-to-cart, checkout, rental period selection | Client app |
| Payment, insurance collection, refund flow | Client app |
| Favorites | Client app |
| Hired products (client view) | Client app |
| Client registration, client profile | Client app |
| Extend-hiring / price-increase flow | Client app |
| Client-authored service rating | Client app *(pending Q7)* |

**The single exception:** if an integration genuinely requires a shared contract — for example, the Employee app must render a product name and image that the Client app also renders — the *type* may be described in `shared/types/api.ts`. A type is not a feature. Nothing else crosses the line.

---

## 7. Architecture rules — `app → features → shared`

### Dependency direction

```
app  --->  features  --->  shared
 |                            ^
 +----------------------------+
```

| Layer | Responsibility | May import | Must NOT import |
|---|---|---|---|
| `app` | Composition root: providers, router, guard wiring, root layout, 404, route error element | `features` via each feature's `index.ts`; `shared` | A feature's internals (`@/features/orders/components/...`) |
| `features/<name>` | One product area: pages, UI, hooks, API functions, schemas, types | `shared`; another feature **only** through its `index.ts` | `app`; another feature's internals |
| `shared` | Generic, product-agnostic building blocks | Other `shared` code, third-party libraries | `features`, `app` |

### Non-negotiable rules for this repository

1. **Components never call axios.** The only path is `component → feature hook → feature api function → shared/api/client`.
2. **No Employee business logic in `shared`.** `shared` must not know what an order status is, what insurance means, or that employees exist. A component named after a domain noun belongs in a feature.
3. **`shared` receives feature content as props or slots.** The app shell takes `navItems` / `content` / `footer`; it never imports from `features`.
4. **Inside a feature, use relative imports. Across layers, use the `@/` alias.**
5. **Never re-export a page module from a feature's `index.ts`** — it defeats code splitting by pulling the page into the main bundle. Export the lazy wrapper, not the module.
6. **Routing infrastructure lives in `app`.** Features export `RouteObject[]`; only `app` builds the router.
7. **No hard-coded route strings.** Use the typed `paths` object in `shared/config/paths.ts`.
8. **No invented API functions, mock data, or placeholder business logic.** A feature that depends on a `[TBD]` endpoint is not started.
9. **Minimal feature-to-feature coupling.** Today only `app` needs `auth`'s guards. No feature should import another.

### Enforcement [Recommended — not yet present]

Convention is not enough. At EMP-0, add `no-restricted-imports` to `eslint.config.js`:

- In `src/shared/**` — forbid `@/features/*` and `@/app/*`
- In `src/features/**` — forbid `@/app/*` and deep imports `@/features/*/*` (allow `@/features/*` only)
- Everywhere — forbid relative imports that climb out of a layer (`../../features/...`)

Also set `"strict": true` explicitly in `tsconfig.app.json` and add the `@/` → `src/` alias in **both** `vite.config.ts` and `tsconfig.app.json`. `any` is forbidden; narrow from `unknown`.

---

## 8. Folder ownership — what each feature actually needs

**Principle: create a folder when a feature needs it, not because the template lists it.** Empty folders are an invitation to invent scope.

### Structure — ✅ built in EMP-0, ⏳ created by a later spec

Anything whose shape depends on the unavailable API contract was deliberately **not** created. An empty folder invites someone to fill it with invented behavior.

```
src/
├── app/
│   ├── main.tsx                   ✅  entry; imports the global stylesheet
│   ├── App.tsx                    ✅  composition root
│   ├── router/
│   │   └── router.tsx             ✅  createBrowserRouter + route composition
│   ├── providers/
│   │   └── AppProviders.tsx       ✅  QueryClientProvider (session/toast providers later)
│   └── components/
│       ├── RootLayout.tsx         ✅  layout + Suspense boundary
│       ├── RouteError.tsx         ✅  route error element, stale-chunk aware
│       ├── NotFoundPage.tsx       ✅  catch-all 404
│       └── FoundationPlaceholder.tsx  ⚠️  TEMPORARY — delete in EMP-1
├── features/
│   ├── auth/      index.ts, routes.ts    ✅  routes array empty until EMP-1
│   ├── orders/    index.ts, routes.ts    ✅  routes array empty until EMP-2
│   ├── profile/   index.ts, routes.ts    ✅  routes array empty until EMP-5
│   └── feedback/                  ⏳  conditional — not created, see §5.4 and Q7
└── shared/
    ├── api/
    │   ├── client.ts              ✅  one axios instance; NO interceptors yet (EMP-1)
    │   ├── errors.ts              ✅  status/network/timeout classification only
    │   ├── queryClient.ts         ✅  React Query defaults
    │   ├── queryKeys.ts           ✅  central key factory, namespaces empty
    │   └── handleUnauthorized.ts  ⏳  EMP-1 — needs the auth contract (Q3)
    ├── components/
    │   ├── LoadingScreen.tsx      ✅
    │   ├── ErrorState.tsx         ✅  message + Retry
    │   ├── EmptyState.tsx         ✅
    │   └── ConfirmDialog.tsx      ⏳  EMP-4 — built with its first real consumer
    ├── config/
    │   ├── paths.ts               ✅  typed route paths
    │   └── env.ts                 ✅  typed VITE_* access with safe defaults
    ├── styles/
    │   └── global.css             ✅  Tailwind entry, @theme tokens block, base layer
    ├── lib/
    │   ├── lazyPage.ts            ✅  React.lazy for named exports + .preload()
    │   ├── safeRedirect.ts        ⏳  EMP-1
    │   └── formatMoney.ts         ⏳  EMP-2 — needs Q11
    ├── layout/
    │   └── AppShell.tsx           ⏳  EMP-2 — no destinations to navigate between yet
    ├── stores/
    │   └── sessionStore.ts        ⏳  EMP-1 — the token shape is unknown (Q3)
    ├── types/
    │   └── api.ts                 ⏳  EMP-1 — written from the real contract, never guessed
    ├── theme/                     ⏳  may never exist: Tailwind tokens live in global.css
    └── hooks/                     ⏳  defer until a hook has two consumers
```

### Per-feature folder decisions

| Folder | `auth` | `profile` | `orders` | `feedback` |
|---|---|---|---|---|
| `index.ts` | ✅ routes, `RequireAuth`, `PublicOnly`, `useSession` | ✅ routes | ✅ routes | conditional |
| `routes.ts` | ✅ `/login` | ✅ `/profile` | ✅ `/orders`, `/orders/:orderId` | conditional |
| `pages/` | ✅ `LoginPage` | ✅ `ProfilePage` | ✅ `OrdersPage`, `OrderDetailsPage` | conditional |
| `components/` | ✅ `LoginForm` | ✅ `ProfileView`, `ProfileEditForm` | ✅ `OrderCard`, `OrderList`, `OrderProductList`, `OrderPriceSummary`, `OrderStatusChip`, `OrderStatusAction` | conditional |
| `api/` | ✅ `auth.ts` | ✅ `profile.ts` | ✅ `orders.ts` | conditional |
| `hooks/` | ✅ `useLogin`, `useCurrentEmployee` | ✅ `useProfile`, `useUpdateProfile` | ✅ `useOrders`, `useOrder`, `useOrderStatusMutation` | conditional |
| `validation/` | ✅ `loginSchema.ts` | ✅ `profileSchema.ts` | ❌ no form in the MVP — the status action is a button, not a form | conditional |
| `types.ts` | ❌ session type is contract-level → `shared/types/api.ts` | ❌ profile type is contract-level → `shared/types/api.ts` | ✅ view-model types (e.g. derived status-action descriptors) used only by `orders` | conditional |

**Why `auth` and `profile` have no `types.ts`:** their domain objects (`EmployeeSession`, `EmployeeProfile`) are API contract types that `shared/api/client.ts` and the session store also touch. Contract types belong in `shared/types/api.ts`; feature-only derived types belong in the feature. `orders` is the one feature with genuinely private view-model types.

**Watch item:** `shared/types/api.ts` and `shared/api/queryKeys.ts` accumulate domain knowledge over time. That is tolerated for contract types and key tuples. It is not a licence to move components there.

---

## 9. Route plan

| Path | Guard | Page | Layout | Loading |
|---|---|---|---|---|
| `/login` | **guest-only** (`PublicOnly`) | `LoginPage` | Full-screen, outside the shell | Lazy |
| `/` | protected | Redirect → `/orders` | — | — |
| `/orders` | **protected** (`RequireAuth`) | `OrdersPage` | App shell | Lazy |
| `/orders/:orderId` | **protected** | `OrderDetailsPage` | App shell | Lazy |
| `/profile` | **protected** | `ProfilePage` | App shell | Lazy |
| `*` | public | `NotFoundPage` | Minimal | Eager |

Decisions:

- **`/orders` is the landing route after login**, not `/profile`. Orders are why the employee opened the app. [Assumed — §3 of the image lists profile first; confirm with design, D6]
- **Typed paths.** `shared/config/paths.ts` exports `paths.orders.list`, `paths.orders.details(id)`, etc. No string literals in components.
- **Lazy pages with preload.** `lazyPage(() => import('./pages/OrdersPage'), m => m.OrdersPage)`; call `.preload()` on nav hover/focus.
- **Two Suspense boundaries.** A full-screen fallback at the root; a thin progress bar inside the shell so navigation does not blank the chrome.
- **Route error element** on the root route, to catch stale-chunk failures after a deploy and offer a reload.
- **No feedback route** in the MVP (§5.4).

### Responsive shell

| Width | Shell |
|---|---|
| `< md` (primary) | Top bar with the page title + bottom navigation: Orders · Profile |
| `≥ md` | Permanent left sidebar with the same two destinations |

The shell is slot-based in `shared/layout/AppShell.tsx` and receives its nav items from `app`. It must not import from `features`.

---

## 10. Authentication and guard requirements

**The frontend consumes authentication. It does not implement it.** No token signing, no password handling, no session logic beyond storing what the API returns.

**Implemented in EMP-1.** Full detail, including every endpoint and all thirteen contract ambiguities, is in [EMPLOYEE-AUTH-API.md](./EMPLOYEE-AUTH-API.md). This table is the summary.

| Concern | Behavior | Status |
|---|---|---|
| Credential fields | **`phone` (8–30) + `password` (max 72, no minimum)** — `LoginRequest` | [Known] |
| Login | RHF + Zod → mutation → **role check** → store session → navigate to the validated `redirect` or `/`, with `replace` | Built |
| **Employee role gate** | `POST /auth/login` is platform-wide and role-agnostic. A session is accepted only when `user.roles` includes `EMPLOYEE`; missing, `null` or `[]` is rejected. Checked **before** the store is written. No redirect to another app. | Built |
| Client validation | Zod mirrors Swagger constraints only — **no phone regex, no password complexity rule** | Built |
| Token storage | Zustand `persist` + `partialize`: `{ accessToken, refreshToken, user, tokenType, expiresIn }` only | Built |
| Storage risk | `localStorage` is XSS-exposed. **An httpOnly cookie is not available** — the contract returns both tokens in the body. Risk accepted and documented. | [Known] — supersedes the earlier "prefer a cookie" note |
| Request interceptor | Reads the token via `useSessionStore.getState()`, sets `Authorization: Bearer <token>`. Attached to protected requests **only**; public auth endpoints use a separate interceptor-free client. | Built |
| **Bootstrap** | **None.** There is no Employee current-user endpoint — `/account/me` is `x-roles: [CLIENT]`. `user` comes from `AuthSession` and is refreshed on every rotation. | **Supersedes the earlier `/me` bootstrap design** |
| Bootstrap UI | **No bootstrap loader**, because there is no bootstrap request | Supersedes earlier |
| **Refresh rotation** | `POST /auth/refresh-token` with the token in the **body**, never as a Bearer. Both tokens are replaced on success. | Built |
| **Single-flight refresh** | At most one refresh in flight; concurrent 401s await the same promise; each request replays exactly once; the rotated pair is persisted before any retry. A duplicate refresh would return `TOKEN_REUSED`, which revokes **every** session the user has. | Built |
| `RequireAuth` | Renders `<Outlet/>`, or redirects to `/login?redirect=<pathname+search>` | Built |
| `PublicOnly` | Redirects an authenticated employee away from the auth pages to `/` | Built |
| Safe redirect | `safeRedirect()` accepts only same-origin relative paths; rejects `//host`, any scheme, backslashes and control characters. Falls back to `/`. | Built |
| Sign-out | `POST /auth/logout` (Bearer + token in body), then clear session, clear query cache, navigate to login — **even if the server call fails**. Excluded from refresh-and-retry. | Built |
| Expired session | Any 401 on an authenticated request → one refresh attempt → on failure clear session, clear cache, **one** notice, redirect to login | Built |
| Login-401 exemption | Login runs on the interceptor-free client, so `INVALID_CREDENTIALS` shows inline and can never trigger the expired-session flow | Built |
| Single handler | **One** `handleSessionExpired()` in `shared/api/authBridge.ts`, used by every transport. Latched, so a burst of failures yields one notice. | Built |
| Layer boundary | `shared` may not import `features`, so the interceptor reaches the refresh function by **dependency injection**: `shared/api/authBridge.ts` owns the mechanism, `app/setupAuthBridge.ts` injects the implementation at startup. | Built |
| Password reset | `/auth/forgot-password` → `/auth/forgot-password/verify-otp` → `/auth/reset-password`, plus `/auth/resend-otp` (`PASSWORD_RESET` only). `phone` and `resetToken` are held **in memory only**. | Built |

**Never log tokens, passwords, reset tokens or full auth responses. Never place a token in a URL.**

**Registration is not implemented** (`/auth/register`, `/auth/verify-otp`): employee accounts are created by an administrator via `POST /admin/employees`.

---

## 11. API information

### 11.1 What is known

Only the *shape of the need* is known, from the planning images. **No path, method, payload, response, or error shape has been provided.**

| # | Capability the Employee frontend requires | Method | Path | Request | Response | Errors |
|---|---|---|---|---|---|---|
| A1 | Employee login | **POST** | **`/auth/login`** | **`{ phone, password }`** | **`AuthSession`** | INVALID_CREDENTIALS 401 · PHONE_NOT_VERIFIED / ACCOUNT_DISABLED 403 · VALIDATION_ERROR 422 · 429 |
| A2 | Current authenticated employee (bootstrap) | — | **No such endpoint** | — | — | — |
| A3 | Sign-out | **POST** | **`/auth/logout`** | **`{ refreshToken }`** + Bearer | `{ message }` | 401 · 422 · 429 |
| A4 | Refresh token (rotating) | **POST** | **`/auth/refresh-token`** | **`{ refreshToken }`** in the body | **`AuthSession`** (new pair) | TOKEN_INVALID / TOKEN_EXPIRED / TOKEN_REUSED 401 |
| A5 | Forgot password | **POST** | **`/auth/forgot-password`** | **`{ phone }`** | `OtpSentResponse` | 422 · 429 |
| A6 | Verify reset OTP | **POST** | **`/auth/forgot-password/verify-otp`** | **`{ phone, otp }`** | `PasswordResetTokenResponse` | OTP_INVALID / OTP_EXPIRED / OTP_ALREADY_USED 422 · OTP_ATTEMPTS_EXCEEDED 429 |
| A7 | Resend reset OTP | **POST** | **`/auth/resend-otp`** | **`{ phone, purpose: 'PASSWORD_RESET' }`** | `OtpSentResponse` | 422 · 429 |
| A8 | Reset password | **POST** | **`/auth/reset-password`** | **`{ resetToken, newPassword, passwordConfirmation }`** | `{ message }` | RESET_TOKEN_INVALID 401 · 422 · 429 |
| P1 | Get employee profile | TBD | **TBD** | — | TBD `EmployeeProfile` | TBD |
| P2 | Update employee profile (name, phone) | TBD | **TBD** | TBD | TBD `EmployeeProfile` | TBD |
| P3 | Upload profile image *(if supported)* | TBD | **TBD** | TBD *(multipart?)* | TBD | TBD |
| O1 | List orders assigned to this employee | TBD | **TBD** | TBD *(filter? page?)* | TBD `OrderSummary[]` | TBD |
| O2 | Get one order's details | TBD | **TBD** | — | TBD `OrderDetails` | TBD |
| O3 | Advance an order's status | TBD | **TBD** | TBD *(target status? action name?)* | TBD `OrderDetails` | TBD |
| F1 | Submit service feedback *(conditional)* | TBD | **TBD** | TBD *(stars 1–5 + text)* | TBD | TBD |

> **The A* rows are [Known]** — taken from `Kanz-Tools-Frontend-Swagger-v1.1.yaml` and implemented in EMP-1; see [EMPLOYEE-AUTH-API.md](./EMPLOYEE-AUTH-API.md). **A2 is resolved as "no such endpoint":** `/account/me` exists but is `x-roles: [CLIENT]`, so it is not used and no Employee `/me` was invented.
>
> **The P\*, O\* and F\* rows remain TBD and are additionally out of date**: they describe an *orders* model, while the Swagger models the employee's work as **Delivery Tasks** (`/delivery/tasks`), with Condition Reports, insurance settlement and payouts as separate resources. Re-planning those is EMP-2's job, not EMP-1's.

**O1 must be scoped to the authenticated employee server-side.** The frontend must never filter another employee's work out of a full list — that is an authorization boundary, not a UI concern. *(Requirement, to be confirmed.)*

### 11.2 Error handling rules (independent of the contract)

| Status | Rule |
|---|---|
| **400** validation | Map the server's field details onto form fields via `setError`; unknown fields → banner or toast |
| **401** | Login endpoint → inline "incorrect credentials". Anywhere else → global expired-session flow |
| **403** | "You don't have access to this order" state. **Do not sign the user out.** |
| **404** | Page-level not-found state with a link back to `/orders` |
| **409** | Conflict on a status transition: show the server's message and refetch the order. Never auto-retry. |
| **429** | "Too many requests, try again shortly"; briefly disable the action |
| **500 / 502** | "Something went wrong on our side" + Retry. React Query retries only `>= 500`, with a low cap. |
| Network failure | "Can't reach the server" + Retry — the most likely error for a field user |

**Never auto-retry a 4xx.** All error inspection goes through `shared/api/errors.ts`; UI code never touches an `AxiosError` directly.

### 11.3 Conventions once the contract arrives

- One axios instance, `baseURL` from `VITE_API_BASE_URL` with a safe default, plus an explicit `timeout`.
- Typed API functions with explicit return types; unwrap any response envelope at the `api/` layer so hooks receive domain objects.
- One `queryKeys` factory with `as const` tuples. No literal query keys anywhere.
- Forward React Query's `signal` to axios so navigation cancels in-flight requests.
- Contract types in one file. **Prefer generating them from the API schema over hand-copying**, if the backend publishes OpenAPI.

---

## 12. Missing API and design information

**These are blocking. Each must be answered before the matching feature is implemented.**

### For the backend team

| # | Question | Blocks |
|---|---|---|
| **Q1** | What is the API base URL for local, staging and production? Is there a dev-proxy convention the three frontends share? | EMP-0 |
| ~~**Q2**~~ | ✅ **ANSWERED by the Swagger.** Credentials are **`phone` (8–30) + `password` (max 72, no minimum)**. No phone format and no complexity rule are specified, so none is enforced client-side. | Closed |
| ~~**Q3**~~ | ✅ **ANSWERED by the Swagger.** Bearer JWT in `Authorization`; `expiresIn` carries the access-token lifetime (and is itself optional); refresh is `POST /auth/refresh-token` with the token **in the body**, rotating both tokens; sign-out **is** a server call (`POST /auth/logout`, Bearer + token in body); **no httpOnly cookie** — both tokens are returned in the response body; **no Employee "current user" endpoint exists**, so there is no bootstrap request. Residual ambiguities are catalogued as A1–A13 in [EMPLOYEE-AUTH-API.md §12](./EMPLOYEE-AUTH-API.md). | Closed |
| **Q4** | Employee profile: exact returned fields. Are `image`, `location` and `age` supported? Is profile-image upload supported, with what endpoint and content type? Which fields are editable? | EMP-5 |
| **Q5** | **Order status: the exact wire values.** The image spells them `pending` / `sended` / `recived` — are those the literal API values, typos to be corrected, or numeric codes? | EMP-2 |
| **Q6** | **Which transitions may the employee perform?** The image shows "if (sended) → reviewed → recived" for the employee, and "if (pending) → reviewed → sended" for the client. Does the employee ever set `sended`, or only `recived`? Does the API return the allowed next action per order, or must the frontend derive it? *(Strong preference: the API returns it.)* | EMP-4 |
| **Q7** | **Does the Employee application own a rating/feedback feature?** Image 1 says yes; image 2 implies it belongs to the client. If the employee rates, what is rated — the client, or the completed job — and what is the endpoint? | EMP-7 / scope |
| **Q8** | Orders list: is it paginated? Filterable by status? Sortable? What are the parameter names? Is the list already scoped server-side to the authenticated employee? | EMP-2 |
| **Q9** | Order location: text address, coordinates, or both? Which map provider is intended, and who supplies the API key? Is a map required for the MVP? | EMP-3 / EMP-8 |
| ~~**Q10**~~ | ✅ **ANSWERED by the Swagger.** Errors are `{ error: { code, message, details[{ field, message }], context, requestId } }` with a stable `ErrorCode` enum; `X-Request-Id` on every error and `Retry-After` on 429. Implemented in `shared/api/errors.ts`; clients branch on `code`, never on message text. | Closed |
| **Q11** | Money fields (`price`, `insurance`, `extra price`): what currency, what numeric type (string, integer minor units, float), and who formats them? | EMP-2 |
| **Q12** | Ordered products in an order: exactly which fields are returned (name, image, quantity, per-item price)? | EMP-3 |

### For the design team

| # | Question | Blocks |
|---|---|---|
| **D1** | Are there Figma files, design tokens, or a brand palette for the Employee app? Must it match the Client/Dashboard visual language? | EMP-0 |
| **D2** | Is the Employee app mobile-only, or must desktop be fully supported? | EMP-0 |
| **D3** | **Resolved for this repository: Tailwind CSS v4**, no component library. Still open: do the Dashboard and Client apps use the same, and is there a shared token set the three should agree on? | — |
| **D4** | Is light/dark mode required? | EMP-0 |
| **D5** | Which language(s), and is right-to-left layout required? *("Kanz" suggests an Arabic-language market — RTL is far cheaper to design in from day one than to retrofit.)* | EMP-0 |
| **D6** | After login, does the employee land on orders or on profile? | EMP-1 |

---

## 13. Data models and relationships

All models below are **[Assumed]** shapes derived from the planning images. **They are a starting point for the conversation with the backend team, not a contract.** Field-level status is marked.

```
Employee ---< Order >--- Client
               |
               +---< OrderProduct >--- Product
               |
               +--- ServiceFeedback?   (conditional — Q7)
```

| Model | Field | Status | Note |
|---|---|---|---|
| `EmployeeSession` | `token` | [Assumed] | Shape depends on Q3 |
| | `employee` | [Assumed] | Minimal identity for the shell |
| `EmployeeProfile` | `id`, `name`, `phone` | [Known] | From the image |
| | `image`, `location`, `age` | **[TBD Q4]** | Render only if returned |
| `OrderSummary` | `id`, `price`, `location`, `status` | [Known] | Drives the order card |
| | `clientName` | **[TBD]** | "client name if available" — confirm it is returned on the list |
| `OrderDetails` | `id`, `status`, `price`, `insurance`, `extraPrice` | [Known] | |
| | `products: OrderProduct[]` | [Known] | |
| | `location` / coordinates | **[TBD Q9]** | |
| | `client` | **[TBD]** | Which client fields may an employee see? A privacy question, not just a contract question. |
| | `allowedActions` | **[TBD Q6]** | Strongly preferred over client-side derivation |
| `OrderProduct` | `productId`, `name`, `quantity` | [Assumed] | **[TBD Q12]** |
| | `image`, `unitPrice` | **[TBD Q12]** | |
| `OrderStatus` | `pending` \| `sended` \| `recived` | [Known, spelling per image] | **[TBD Q5]** — confirm literal wire values |
| `ServiceFeedback` | `orderId`, `stars` (1–5), `comment` | [Assumed] | **[TBD Q7]** — may not exist in this app |

**Relationships the Employee frontend relies on:** one order belongs to exactly one employee (server-enforced) and one client; an order contains many ordered products; an order has exactly one current status; feedback, if it exists here, attaches to one order.

**Naming note:** the planning images use `sended` / `recived` / `catigories`. If those are the literal API values, the frontend mirrors them exactly in types and never "corrects" them — a silently corrected value is a silent bug. If the backend intends to fix the spelling, that is a breaking change for all three frontends and must be agreed now, before any of the three teams ships (§15).

---

## 14. State ownership

| State | Home | Examples |
|---|---|---|
| Anything from the API | **React Query** | Orders list, order details, employee profile, current employee |
| Small global client state | **Zustand** | `{ token, employee }` — nothing else |
| Component UI state | **Local `useState`** | Confirm-dialog open, menu anchor, profile edit mode, mobile drawer |
| Form state | **React Hook Form** | Login form, profile edit form |
| Shareable / reload-safe state | **URL** | `?redirect=` after a guard bounce; later `?status=` filter and `?page=` |

### Rules

1. **Never copy query data into `useState` or Zustand.** The profile edit form is seeded from query data via `defaultValues` / `reset` — it does not mirror it.
2. **Global store only** when state is needed outside React (the axios interceptor reads the token) or by distant components. Today that is the session, and only the session.
3. **Persist the minimum.** `partialize` to `{ token, employee }`. Never persist actions; never persist server data.
4. **Order filter, pagination and the selected order live in the URL**, not a store. An order link must be shareable and survive reload.
5. **The selected order id comes from the route param**, never from state.

### React Query defaults

- `staleTime` ≈ 30 s for lists, higher for the profile
- `refetchOnWindowFocus: false` — the user is on mobile; refocus churn costs data
- Retry only on `>= 500` and network errors, with a low cap. Never retry 4xx.
- **Invalidate by prefix:** a successful status transition invalidates `['orders']`, refreshing both the list and the details.

### Query key plan

```
queryKeys.session.current()      ->  ['session', 'current']
queryKeys.profile.detail()       ->  ['profile']
queryKeys.orders.list(filters)   ->  ['orders', 'list', filters]
queryKeys.orders.detail(orderId) ->  ['orders', 'detail', orderId]
```

---

## 15. Team boundaries and cross-repo coordination

### The situation [Known]

The Dashboard and Client applications **are not in this repository**. This repo's git remote is `kanz-tools-employee` and it contains no code owned by another team.

**Therefore there are no shared *files* to coordinate today.** The files usually flagged as shared — `shared/api/client.ts`, `shared/types`, `shared/theme`, `app/router`, shared layout and providers — are files this repository will create and **own outright**. No other team can break them, and changing them breaks no one else.

What *is* shared is the **contract**, and it is shared across repositories.

### Cross-repo coordination surface

| Coordination item | Lives here as | Owner | Rule |
|---|---|---|---|
| **API contract** (endpoints, payloads, error envelope) | `shared/types/api.ts` | **Backend team** | The single source of truth. No frontend team alters it unilaterally. Ideally published as OpenAPI and generated, not hand-copied by three teams. |
| **Order status values** | `shared/types/api.ts` | **Backend team** | All three apps render these. A spelling change (`sended` → `sent`) breaks all three — agree before anyone ships. |
| **Auth token contract** (header scheme, lifetime, storage) | `shared/api/client.ts`, `shared/stores/sessionStore.ts` | **Backend defines; each app implements** | Employee, Client and Admin sessions are separate. A shared *scheme*, not a shared session. |
| **Error envelope** | `shared/api/errors.ts` | **Backend team** | One shape across all endpoints; each frontend writes its own normalizer. |
| **Design tokens / UI library** | the `@theme` block in `shared/styles/global.css` | **Design + all three frontend leads** | Decide once (D1–D5). Divergence here is the most expensive mistake available. |
| `app/router/router.tsx`, `shared/layout/AppShell.tsx`, `shared/components/*` | — | **Employee team, sole owner** | Employee-only. No coordination needed. |

### Rules of engagement

1. **This repository contains Employee functionality only.** No Dashboard or Client feature, route, folder or placeholder enters it.
2. **Never modify or rename a file owned by another team.** Today that is impossible by construction; the rule stays true if the repos are ever merged into a monorepo.
3. **Do not duplicate infrastructure that already exists.** Before writing an axios client, a theme or a type file, check whether the Client or Dashboard repo already has one worth extracting and sharing.
4. **A contract change is never silent.** If the Employee team needs a field added, removed or renamed, raise it with the backend team *and* both frontend teams, with the impact stated, before any code depends on it.
5. **If a type must be duplicated across repos**, note its origin in a comment and keep the shape byte-identical. A drifted copy is worse than no copy.

### Recommendation: extract a shared contract package [Recommended]

Three repositories hand-copying the same API types will drift — the most predictable failure mode in this setup. Two options, in order of preference:

1. **The backend publishes OpenAPI**, and each frontend generates `shared/types/api.ts` from it in a build step. No hand-copying, no drift.
2. **A small published package** (`@kanz/api-types`), owned by the backend team and versioned, containing only types and status enums.

Until one exists, `shared/types/api.ts` is a hand-maintained mirror and must say so in a header comment.

### Branch and ownership strategy for the Employee team

- **Trunk:** `main`, protected, always deployable.
- **Branches:** one per implementation spec — `feat/EMP-1-auth-login`, `feat/EMP-2-orders-list`. Short-lived, one spec each.
- **Commits:** conventional and scoped — `feat(orders): order details page`, `fix(auth): preserve redirect on expiry`.
- **PRs:** one per spec, with the acceptance-criteria checklist in the description, reviewed by another Employee team member.
- **Ordering:** EMP-0 lands first and alone. It touches the foundation every later branch builds on; parallel work before it merges will conflict.
- **After EMP-0:** `profile` and `orders` can proceed in parallel — they share no files.
- **Cross-repo changes** (a type the Client app also uses) are raised as an issue before the PR, never slipped into a feature branch.

---

## 16. Implementation-spec groups

Every spec is now written, in [`docs/implementation-specs/`](./implementation-specs/). Read [CONVENTIONS.md](./implementation-specs/CONVENTIONS.md) before implementing any of them. Only EMP-0 is implemented; the rest describe future work and several are hard-blocked on §12.

| ID | Spec group | Covers | Blocked by |
|---|---|---|---|
| **EMP-0** ✅ | [Foundation](./implementation-specs/EMP-0-foundation/SPEC.md) | Dependencies; `@/` alias; `strict: true`; ESLint layer boundaries; `app`/`features`/`shared` structure; Tailwind CSS v4; axios client (no interceptors); error normalizer; query client + keys; `paths`; `env`; `lazyPage`; `EmptyState`/`ErrorState`/`LoadingScreen`; router with 404 + error element; Vite starter removed | **Done** |
| **EMP-1** | Authentication | Login page + form + Zod schema; login mutation; session store; bootstrap + full-screen loader; `RequireAuth`; `PublicOnly`; safe redirect; sign-out; 401 handling | Q2, Q3, D6 |
| **EMP-2** | Orders list | `/orders`; `OrderCard`; loading skeletons, empty, error + retry; `useOrders`; `orders/api` | Q5, Q8, Q11, EMP-1 |
| **EMP-3** | Order details | `/orders/:orderId`; ordered products; price / insurance / extra price; status chip; 403 and 404 states | Q5, Q9, Q11, Q12, EMP-2 |
| **EMP-4** | Status transition | The allowed action; `ConfirmDialog`; mutation with pending state; prefix invalidation; 409 handling; success feedback | **Q6** (hard blocker), EMP-3 |
| **EMP-5** | Employee profile | `/profile`; view; inline edit of name + phone; RHF + Zod; server-error mapping; image upload *only if* Q4 confirms it | Q4, EMP-1 |
| **EMP-6** | Polish and QA | Responsive pass (390 / 768 / 1024 / 1440); accessibility pass; reduced motion; README; **add Vitest + Testing Library** covering the error normalizer, guards and `safeRedirect` | EMP-0…EMP-5 |
| **EMP-7** | Feedback *(conditional)* | Only if Q7 confirms the Employee app owns it. Scope per §5.4. | **Q7** |
| **EMP-8** | Order map *(deferred)* | Map rendering on order details | Q9 |
| **EMP-9** | Filters and pagination *(deferred)* | URL-driven status filter and paging | Q8 |

---

## 17. Recommended implementation order

1. **EMP-0 — Foundation.** Alone, merged before anything else starts.
2. **EMP-1 — Authentication.** Nothing else is reachable without it. *(Blocked until Q2 and Q3 are answered — do not build a login form against guessed fields.)*
3. **EMP-2 — Orders list.** The first screen with real product value.
4. **EMP-3 — Order details.**
5. **EMP-4 — Status transition.** The MVP's reason to exist; it lands last among the order specs because it depends on the detail view.
6. **EMP-5 — Profile.** Can run in parallel with EMP-2…EMP-4 if a second developer is available.
7. **EMP-6 — Polish, accessibility, tests, README.**
8. Then, and only if confirmed: EMP-7, EMP-8, EMP-9.

Build in dependency order, keep each step shippable, and leave `// TODO(EMP-n)` markers for deferred work rather than building ahead.

### Definition of done for every spec

- [ ] All four UI states present: loading (skeleton shaped like the result), empty, error (with retry), success feedback
- [ ] No axios call in a component
- [ ] No hard-coded route string, query key, or hex color
- [ ] No `any`
- [ ] Works at 390 px with no horizontal overflow
- [ ] Keyboard-operable; icon-only buttons have `aria-label`
- [ ] `npm run build` and `npm run lint` pass
- [ ] Every acceptance criterion checked off individually

---

## 18. Risks, assumptions and open questions

### Risks

| Risk | Impact | Mitigation |
|---|---|---|
| **No API contract exists** | Nothing beyond EMP-0 can be implemented honestly | Q1–Q12 answered before the matching spec. Build EMP-0 meanwhile — it needs no contract. |
| **Login fields are unknown** (Q2) | The first feature is blocked | Treat Q2 as the highest-priority question |
| **Status transition rules are unknown** (Q6) | The core feature is blocked; guessing the workflow risks recording a false handover | Ask the API to return the allowed action per order. Never derive it client-side. |
| **Feedback ownership is contradictory** (Q7) | Risk of building an entire feature for the wrong application | Do not create `features/feedback` until answered |
| **Three teams hand-copying API types** | Silent drift; runtime bugs that type-check cleanly | Push for generated types or a shared package (§15) |
| **Divergent UI across the three apps** | Three design systems; no reuse; an inconsistent product | This repo has chosen Tailwind CSS v4. Confirm the other two match, and agree a shared token set (D1, D3). |
| **Status spelling (`sended` / `recived`)** | A later correction is a breaking change for all three apps | Confirm in Q5 before anyone ships |
| **Poor field connectivity** | Employees lose work or double-submit | No optimistic status updates; explicit retry everywhere; disable-while-pending |
| **RTL not planned for** (D5) | Expensive retrofit across every screen | Decide before EMP-0 |
| **Starter template still in `src/`** | Dead code and a confusing first impression | Removed in EMP-0 |

### Assumptions (each must be confirmed)

1. Orders are assigned by the Dashboard; the employee never creates one.
2. The orders list is scoped to the authenticated employee **server-side**.
3. The employee sees only their own orders — no cross-employee visibility.
4. Mobile is the primary device.
5. The employee performs at most one status transition per order visit.
6. `/orders` is the post-login landing route.
7. Money values are returned pre-rounded, in a single currency.
8. No real-time push is required; a refetch on navigation suffices.
9. The Employee app has no registration — accounts are created in the Dashboard.
10. One employee identity per device; no account switching.

### Open questions

All twelve backend questions (Q1–Q12) and six design questions (D1–D6) are in §12. **The three that block the most work, in order: Q2 (login fields), Q6 (status transitions), Q7 (feedback ownership).**

---

## 19. Manual demo flow

Once the MVP is complete, demo it **on a phone or at 390 px**, in this order:

1. **Cold start** → open `/orders` while signed out → redirected to `/login` with `?redirect=/orders`.
2. **Invalid credentials** → inline error on the form. No toast, no sign-out loop, no redirect.
3. **Valid credentials** → land on `/orders`, with the intended URL honoured.
4. **Orders list** → skeletons, then the cards: price, location, client name, status chip.
5. **Empty state** → an account with no assigned orders shows the empty state, not a blank screen.
6. **Open an order** → ordered products, price, insurance, extra price, status, location.
7. **Perform the status action** → confirm dialog → pending state → success toast → status updated on the detail view **and** on the list behind it.
8. **Double-submit attempt** → the button is disabled; no second request fires.
9. **Forced failure** (throttle or go offline mid-action) → clear error, Retry works, and the status is *not* falsely advanced.
10. **Profile** → view, edit name and phone, save, success feedback, values persist after reload.
11. **Session expiry** (clear the stored token, then act) → one warning, redirect to login, no toast storm.
12. **Sign out** → session and query cache cleared; the back button cannot reach a protected page.
13. **404** → an unknown URL shows the not-found page with a route back.
14. **Widths** → 390 / 768 / 1024 / 1440; no horizontal overflow at any width.
15. **Keyboard-only** → complete login → orders → details → status action without a mouse.

---

## 20. Status of this document

**Current phase: EMP-1 Authentication, implemented.** The EMP-0 foundation plus the full Auth surface — login with Employee-role gating, OTP password reset, single-flight refresh rotation, logout, guards, session storage and error handling — exist and pass `npx tsc -b`, `npm run lint` and `npm run build`.

**Runtime behavior is unverified.** No backend is reachable from the development environment and no Employee account is available, so nothing in the Auth flow has been exercised against a live API. See [EMP-1-auth/SPEC.md §14](./implementation-specs/EMP-1-auth/SPEC.md).

**No other product feature exists.** There is no task list, no profile behavior, no condition reports, no insurance or payout logic, no mock data and no placeholder business logic. The only signed-in screen is a clearly labelled temporary placeholder, replaced in EMP-2.

**Sections 9, 11 (P\*/O\*/F\* rows) and 13 are superseded by the Swagger** wherever they describe an *orders* model: the contract models the employee's work as **Delivery Tasks**. They are left in place as a record of the pre-contract plan and will be rewritten when EMP-2 is scoped. §10 and the Auth rows of §11–12 **have** been brought in line.

Q2, Q3 and Q10 are closed. Open questions now live in [EMPLOYEE-AUTH-API.md §12](./EMPLOYEE-AUTH-API.md) (A1–A13); the most consequential is **A1** — is `roles` always returned on login? The entire Employee gate rests on it.
