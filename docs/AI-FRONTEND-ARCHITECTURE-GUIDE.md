# AI Frontend Architecture Guide

Labels used throughout:

- **[Verified]** — confirmed in the AI Hub `client/` code during the audit.
- **[Spec'd]** — described in AI Hub planning docs but not yet built there.
- **[Recommended]** — general practice or improvement, *not* present in AI Hub. Never present these as existing behavior.

---

## 1. Purpose

This guide is a reusable reference for planning and building **React + TypeScript** frontends with a **feature-based architecture**. It is written for developers and for coding agents (Claude Code, Kiro, etc.).

It must be **adapted** to each project's requirements, design and API contract. Do not copy it, or the AI Hub structure, blindly. Treat the backend as an **external API dependency**: this guide covers only how the frontend consumes it.

---

## 2. Recommended Frontend Stack

| Library | Solves | Use when | Do NOT put in it |
|---|---|---|---|
| **React** [Verified] | Component UI | Always | Data fetching logic inside components; business rules |
| **TypeScript (strict)** [Verified TS; explicit `strict: true` is Recommended] | Compile-time safety | Always. Set `"strict": true` explicitly | `any`; use `unknown` and narrow |
| **Vite** [Verified] | Dev server, bundling, env handling, `@` alias | Always for SPAs | Secrets (anything `VITE_*` is public in the bundle) |
| **React Router** [Verified] | Routing, nested layouts, error elements | Multi-page SPAs | Server data caches; auth logic beyond guards/redirects |
| **TanStack React Query** [Verified] | Server state: caching, loading/error, invalidation, retries | Any data coming from the API | Client-only UI state; copies of query data in `useState`/Zustand |
| **Zustand** [Verified] | Small global client state (AI Hub: session token + user, persisted) | State needed outside React (interceptors) or shared across distant components | Server data, form state, dialog open flags |
| **Axios** [Verified] | HTTP client with interceptors | One shared instance for the whole app | UI imports, per-component instances |
| **React Hook Form** [Verified] | Form state, perf, submit handling | Any non-trivial form | Server data caches; global state |
| **Zod** [Verified] | Schemas, inferred types, validation messages | Form validation; optionally response parsing [Recommended] | Business rules that only the server can decide |
| **Material UI** [Verified] | Accessible components, theming, responsive utilities | When you want a complete design system | Hard-coded hex colors outside the theme |
| **Snackbar lib (notistack)** [Verified] | Stackable toasts | Success/error feedback | Persistent errors that need an inline message |
| **dnd-kit** [Recommended, not in AI Hub] | Accessible drag-and-drop with keyboard support | Only if reordering/drag is a requirement | Persistent order logic; always persist order via the API |
| **react-markdown** [Recommended, not in AI Hub] | Safe Markdown → React rendering | Only if Markdown content must be displayed | Raw HTML rendering (see §18) |

---

## 3. Frontend Architecture

**Dependency direction [Verified, enforced by ESLint `no-restricted-imports`]:**

```
app  →  features  →  shared
```

| Layer | Responsibility | May import | Must NOT import |
|---|---|---|---|
| `app` | Composition root: providers, router, global layout wiring, 404/error pages | `features` (via each feature's public `index.ts`), `shared` | Feature internals (`@/features/x/components/...`) |
| `features/<name>` | One product area: its pages, UI, hooks, API functions, schemas, types | `shared`; another feature **only** through its `index.ts` | `app`; another feature's internals |
| `shared` | Generic, reusable building blocks | Other `shared` code, libraries | `features`, `app` |

Rules:

1. Inside a feature use relative imports; across layers use the `@/` alias.
2. If `shared` UI needs feature content, receive it as a **prop or slot** (AI Hub's `AppShell` takes `navItems`, `content`, `footer` [Verified]).
3. Avoid feature-to-feature coupling. If two features need the same thing, move it to `shared` only if it is genuinely generic; otherwise expose it from one feature's public API.
4. Enforce the rules in `eslint.config.js`, not by convention alone.

---

## 4. Recommended Folder Structure

```
src/
├── app/
│   ├── App.tsx              required  provider tree
│   ├── main.tsx             required  entry (or at src/main.tsx)
│   ├── router/              required  router + route composition (AI Hub: router.tsx)
│   ├── providers/           optional  extract when App.tsx grows
│   └── components/          required  RootLayout, RouteError, NotFoundPage
├── features/
│   └── feature-name/
│       ├── index.ts         required  public API
│       ├── routes.ts        required  lazy pages + RouteObject[]
│       ├── pages/           required  route-level components
│       ├── components/      required  feature-only UI
│       ├── api/             required  plain async functions per endpoint
│       ├── hooks/           required  query/mutation hooks
│       ├── queries.ts       optional  alternative to hooks/ for query option factories
│       ├── validation/      optional  zod schemas (AI Hub: schemas.ts or form-local config.ts)
│       └── types.ts         optional  feature-only types
└── shared/
    ├── api/                 required  axios client, errors, queryClient, queryKeys
    ├── components/          required  EmptyState, ErrorState, ConfirmDialog, LoadingScreen
    ├── config/              required  typed route paths
    ├── hooks/               optional  generic hooks
    ├── layout/              if app has a shell
    ├── lib/                 optional  framework helpers (lazyPage)
    ├── stores/              if global client state exists
    ├── theme/               required  theme + provider
    └── types/               required  API contract types (see risk below)
```

Notes:

- AI Hub actually uses `shared/stores/`, `shared/utils/` and `shared/types/api.ts`, has **no top-level `validation/` folder**, and puts `router.tsx` as a single file in `app/` [Verified]. The structure above adjusts those to be more conventional [Recommended]. Pick **one** location for schemas and stay consistent (AI Hub mixes `schemas.ts` and `register-form/config.ts`).
- Create folders only when a feature needs them.
- **Risk:** `shared/types` and `shared/api/queryKeys.ts` tend to accumulate domain knowledge. Acceptable for contract types; keep feature-only types in the feature.

---

## 5. Feature-Based Development

Build a feature in this order:

1. **Boundary** — name the feature after a product area and list what it owns (routes, data, UI). Decide what is *not* in it.
2. **API functions** (`api/*.ts`) — plain async functions using the shared axios client; unwrap response envelopes and return typed domain objects [Verified].
3. **Query keys** — add entries to the central key factory.
4. **Hooks** (`hooks/`) — `useQuery`/`useMutation` wrappers. Components never call axios [Verified convention].
5. **Validation** — zod schema per form; infer types with `z.infer`.
6. **Components** — feature-only UI, each handling loading/empty/error/success.
7. **Pages** — thin route components that compose hooks and components.
8. **Routes** (`routes.ts`) — pages wrapped in `lazyPage(...)` plus `RouteObject[]`.
9. **Public exports** (`index.ts`) — routes, the lazy page objects (for preload), hooks/components other features need, public types. **Never** re-export a page module directly, or it lands in the main bundle [Verified rule].
10. **Mount** in `app/router`, add a navigation link if needed.

**Required UI states for every data view:** loading (skeleton shaped like the result), empty, error (with retry), and success feedback for mutations.

**Keeping business code out of `shared`:**

- Ask: "Would a different product reuse this unchanged?" If not, it belongs in a feature.
- Prefer props/slots/render callbacks over importing feature code.
- Domain-named components (e.g. `ProviderAvatar`-style) in `shared` are a smell; AI Hub has a few [Verified weakness]. Put them in the owning feature, or export from its public API.

---

## 6. Project Analysis Before Coding

**Instruction to the agent: analyze first, produce a written analysis, and WAIT for approval before writing code.**

Checklist:

- [ ] Product idea and goal
- [ ] Target users and their jobs
- [ ] Main user flow (happy path end to end)
- [ ] Functional and non-functional requirements
- [ ] User stories with acceptance criteria
- [ ] Route map (public / guest-only / protected / dynamic)
- [ ] API contract: endpoints, methods, payloads, responses, error shapes (read the actual type file)
- [ ] Data models and their relationships
- [ ] Authentication requirements (login method, token handling, session expiry)
- [ ] Design files / tokens / breakpoints
- [ ] Responsive requirements
- [ ] Risks, unknowns and dependencies (missing endpoints, rate limits, third-party limits)
- [ ] MVP scope vs bonus features

Output: a short analysis document and a list of open questions. Do not start coding until the human approves.

---

## 7. Implementation Specification Workflow

Write a spec **per feature or story** before implementing. AI Hub uses `stories/` (cards) plus `implementation-specs/<ID>-<slug>/SPEC.md` and a `CONVENTIONS.md` read first [Verified]. Its template has Goal, Current state, API, Files, Steps, Acceptance criteria, Verify, Out of scope. It lacks several items below (user flow, validation, states, risks, testing); this guide's template **extends** it [Recommended].

Workflow: story card → spec → human approval → implement one spec → build + lint → verify acceptance criteria → commit.

### Reusable template

```markdown
# <ID> · <Feature name>: implementation spec

## Goal
## User story
As a <user> I want <capability> so that <benefit>.
## User flow
1. …
## Acceptance criteria
- [ ] …
## Routes
| Path | Guard (public/guest/protected) | Page |
## API endpoints
| Method | Path | Request payload | Response type | Error responses |
## Validation rules
| Field | Rule | Message |
## State ownership
| State | Home (query / store / local / form / URL) |
## UI states
- Loading:
- Empty:
- Error (with retry?):
- Success feedback:
## Responsive behavior
## Accessibility requirements
## Optimistic update requirements
(None / describe the optimistic change and rollback)
## Risks
## Manual testing checklist
- [ ] …
## Files expected to be created or modified
| Action | Path | What |
## Out of scope
```

### Complete generic example: "Notes list with create and delete"

```markdown
# NOTES-1 · Notes list: implementation spec

## Goal
Signed-in users can see their notes, add a note and delete a note.

## User story
As a user I want to manage short notes so that I can keep track of ideas.

## User flow
1. User opens /notes and sees their notes (or an empty state).
2. User clicks "Add note", fills a title, submits.
3. The note appears in the list and a success toast shows.
4. User clicks delete, confirms in a dialog; the note disappears.

## Acceptance criteria
- [ ] /notes requires a session; guests are redirected to /login
- [ ] Loading shows skeleton rows; empty shows an empty state with "Add note"
- [ ] Title is required, max 120 chars; inline errors; submit disabled while pending
- [ ] Server validation errors appear under the matching field
- [ ] Delete requires confirmation and removes the note immediately (optimistic), restoring it on failure
- [ ] Works at 390px without horizontal scroll; dialog is keyboard operable

## Routes
| /notes | protected | NotesPage (lazy) |

## API endpoints
| GET | /notes | – | { notes: Note[] } | 401 |
| POST | /notes | { title: string } | { note: Note } | 400 VALIDATION, 401, 429 |
| DELETE | /notes/:id | – | 204 | 401, 404 |

## Validation rules
| title | trimmed, 1–120 chars | "Title is required" / "Title must be at most 120 characters" |

## State ownership
| Notes list | React Query ['notes'] |
| Add dialog open | local useState |
| Form values/errors | React Hook Form |
| Search text (if added) | URL ?q= |

## UI states
- Loading: 5 skeleton rows
- Empty: "No notes yet" + "Add note"
- Error: "Couldn't load your notes" + Retry (refetch)
- Success: "Note added", "Note deleted"

## Responsive behavior
Single column <768px; dialog full width on mobile; long titles wrap or ellipsize.

## Accessibility requirements
Icon buttons have aria-labels; dialog has title and returns focus to the trigger; errors tied to fields.

## Optimistic update requirements
Delete: remove from ['notes'] in onMutate, snapshot previous list, restore in onError, invalidate in onSettled.

## Risks
Duplicate submits; delete of a note already deleted elsewhere (404 → treat as success).

## Manual testing checklist
- [ ] Empty, loading (throttle network), error (offline) states
- [ ] Create with invalid and valid data; double-click submit
- [ ] Delete success and forced failure (rollback)
- [ ] 1440 / 1024 / 768 / 390 widths; keyboard-only flow

## Files expected to be created or modified
| create | src/features/notes/{index.ts,routes.ts,types.ts} |
| create | src/features/notes/api/notes.ts |
| create | src/features/notes/hooks/{useNotes.ts,useNoteMutations.ts} |
| create | src/features/notes/validation/noteSchema.ts |
| create | src/features/notes/components/{NoteList,NoteForm}.tsx, pages/NotesPage.tsx |
| modify | src/shared/api/queryKeys.ts, src/app/router, navigation |
```

---

## 8. Authentication Flow

The frontend **consumes** authentication APIs. It does not implement backend authentication logic, token signing or password handling.

**Status in AI Hub:** register, token persistence, bearer interceptor and a basic 401 handler are **[Verified]**. Login form, guards, bootstrap, logout and redirect are **[Spec'd, not built]**. Everything below marked otherwise is the target design.

| Step | Pattern |
|---|---|
| Register | RHF + zod form → mutation → store session → navigate with `replace` [Verified] |
| Login | Same shape as register; an incorrect-credentials 401 must **not** trigger the global expired-session handler [Verified: interceptor skips the login URL] |
| Client-side validation | Zod mirrors known rules (required, email format, min length) for fast feedback; the server remains authoritative |
| Token persistence | Zustand `persist` with `partialize` so only the session is stored, never actions [Verified]. `localStorage` is XSS-exposed; prefer an httpOnly cookie if the API supports it [Recommended] |
| Auth bootstrap | On startup, if a token exists, call the authenticated "current user" endpoint (`/auth/me`) via a query; update the stored user on success [Spec'd] |
| Full-screen loading | Show a full-screen loader while bootstrap is pending so protected content never flashes [Recommended] |
| Protected routes | `RequireAuth`: render `<Outlet/>` or `<Navigate to="/login?redirect=…" replace/>` [Spec'd] |
| Guest routes | `PublicOnly`: redirect signed-in users away from login/register [Spec'd] |
| Redirect handling | Remember the intended URL in a query param; validate with a `safeRedirect` helper (see §13) [Spec'd] |
| Logout | Clear session store **and** `queryClient.clear()`, then navigate to login. No server call is required if the API is stateless; follow the API contract [Recommended; AI Hub's Sign out currently only navigates] |
| Expired session | Any 401 on an authenticated request: clear session, clear query cache, show one warning, redirect to login with `redirect` |
| Global 401 handling | Implement **one** `handleUnauthorized()` in `shared`, called by every transport (axios interceptor *and* any `fetch`/streaming code) [Recommended; AI Hub duplicates it] |
| Duplicate snackbar prevention | Guard with a module flag reset after a short delay (AI Hub: 2 s [Verified]) plus the snackbar library's `preventDuplicate` [Verified]. A flag that resets once the session is cleared is more robust [Recommended] |

Never log tokens, passwords or full auth responses.

---

## 9. API Integration

Structure [Verified]:

```
component → feature hook (React Query) → feature api/*.ts → shared/api/client.ts (axios)
```

- **Shared Axios client** with `baseURL` from an env variable with a safe default (e.g. `/api` behind the dev proxy). Add a `timeout` [Recommended].
- **Request interceptor**: reads the token from the store with `getState()` and sets `Authorization: Bearer <token>` [Verified].
- **Response interceptor**: central handling of 401 only; everything else is surfaced to callers [Verified].
- **Typed API functions**: explicit return types; unwrap envelopes.
- **Error normalization** [Verified pattern]: one module exposing `getApiError`, `getErrorStatus`, `getErrorMessage`, `getFieldErrors`, built on a structural type guard for the API's error body. UI code never inspects `AxiosError` directly.
- **Query keys**: one factory (`queryKeys`) with `as const` tuples. Avoid literal keys elsewhere (AI Hub has a few [Verified weakness]).
- **No API calls inside UI components**; no duplicated endpoint strings.
- **No tokens or secrets in logs**, error reports or URLs.
- Forward React Query's `signal` to axios so navigation cancels requests [Recommended].
- Keep contract types in one file; prefer generating them from the API schema over hand-copying [Recommended; AI Hub copies by hand].

### Error handling rules

| Case | Rule |
|---|---|
| **400** validation | Map `details[]` to form fields (`getFieldErrors`); unknown fields → banner/snackbar |
| **401** | Auth endpoints: show inline "invalid credentials". Elsewhere: global expired-session flow |
| **403** | Show a "You don't have access" state; do not log the user out |
| **404** | Page-level "not found" empty state with a way back; treat 404 on delete as already-done |
| **409** | Conflict: show on the relevant field (e.g. "already exists") or an explanatory message |
| **429** | Friendly "Too many requests, try again shortly"; disable the action briefly; never retry in a tight loop |
| **500 / 502** | "Something went wrong on our side" + Retry. React Query retries only ≥500 with a low cap [Verified] |
| **Network failure** | "Can't reach the server" (AI Hub maps axios "Network Error" to this [Verified]) + Retry |

Never retry 4xx automatically [Verified default].

---

## 10. State Ownership

| State | Home | Example |
|---|---|---|
| Anything from the API | **React Query** | lists, details, current user |
| Small global client state | **Zustand** | session token/user (needed by interceptors), user preferences |
| Component UI state | **Local `useState`** | dialog open, menu anchor, composer text |
| Form state | **React Hook Form** | values, touched, errors |
| Shareable / reload-safe state | **URL** | filters, search, selected item id, tab, redirect target |

Rules to prevent unnecessary global state:

1. Never copy query data into `useState` or a store [Verified rule].
2. Global store only if state is used outside React (interceptors) or by distant components.
3. Persist only what must survive reload, and persist the minimum.
4. Selected item or active filter → URL, not a store [Verified in AI Hub: selected conversation and provider filter].
5. Fast-changing transient state (e.g. streaming draft) stays local to the owning hook; finished data lives in the query cache [Verified].
6. Let the UI library own what it already owns (AI Hub leaves theme mode to MUI's `useColorScheme` [Verified]).

---

## 11. Queries, Mutations and Optimistic Updates

**Queries**

- Set sensible global defaults: `staleTime`, `refetchOnWindowFocus`, retry only for 5xx [Verified].
- Handle `isPending` → skeleton, `error` → `ErrorState` with `refetch`, empty → `EmptyState`.
- Use `enabled` for dependent queries.

**Mutation lifecycle:** `onMutate` (optional optimistic change) → `mutationFn` → `onSuccess` (feedback, navigation) → `onError` (map errors, rollback) → `onSettled` (invalidate).

**Cache strategy**

- **Invalidate by prefix**: invalidating `['providers']` also refreshes `['providers', id, 'models']` [Verified].
- **Update cached data directly** when the response already contains the new truth (`setQueryData` after create/update/test), then invalidate to stay consistent [Verified].
- **Seed a detail cache** from the create response so the next screen renders without a GET [Verified].

**Optimistic updates**

- AI Hub's real example is manual and chat-specific: add a temporary item to the cache, replace it on server confirmation, **remove it on pre-flight failure** [Verified]. Ordinary mutations there are *not* optimistic [Verified].
- Standard recipe [Recommended]: in `onMutate` cancel related queries, snapshot previous data, apply the change; in `onError` restore the snapshot; in `onSettled` invalidate.
- **Prefer invalidation instead** when: the server computes derived values, the operation can fail often, ordering/permissions are complex, or the UI cost of a flicker is low.

**Avoiding request waterfalls** [Recommended]: fire independent queries in parallel (`useQueries`, multiple hooks), start dependent fetches as early as possible, and prefetch route chunks and data on hover/focus (AI Hub preloads page chunks on hover [Verified]).

**Debouncing server-backed search** [Recommended]: keep the input in local state, debounce (≈300 ms) into the URL or query key, use `placeholderData: keepPreviousData` to avoid flashing, and never fire a request per keystroke. AI Hub has search keyed in `queryKeys.conversations(search)` but the search UI is not built yet.

---

## 12. Forms and Validation

Pattern [Verified]: `useForm({ resolver: zodResolver(schema), mode: 'onTouched' })`, `noValidate` on the `<form>`, fields registered with `{...register('x')}`.

- **Schema**: one zod schema per form; `trim()`, length limits, `.refine` for cross-field checks with `path`. Infer the form type with `z.infer`.
- **Default values**: always supply `defaultValues` (empty strings) so inputs are controlled consistently.
- **Field errors**: `error={Boolean(errors.x)}` and `helperText={errors.x?.message}`.
- **Server validation errors**: map `details[]` to fields with `setError`; status 409 → the relevant field; anything unexpected → banner or snackbar. A shared helper keeps dialogs consistent [Verified pattern in the provider dialogs].
- **Submit loading state**: disable the submit button and show an inline spinner while pending [Verified].
- **Prevent duplicate submission**: disable while pending, and block Esc/backdrop dismissal of a dialog while its request runs [Verified].
- **Secret fields**: `reset()` the form on close so sensitive values don't outlive the dialog [Verified].
- **Unsaved changes** [Recommended]: use `formState.isDirty`; block navigation with the router's blocker and `beforeunload`.
- **Confirmation before discarding** [Recommended]: when a dirty form is closed, open a `ConfirmDialog` ("Discard changes?").
- **Accessibility**: real `<label>`s (MUI `label` prop), `autoComplete` attributes [Verified], error text linked to the field (MUI `helperText` does this), `autoFocus` on the first field only when appropriate.

Do not trust client validation for security; it only improves feedback.

---

## 13. Routing and Code Splitting

[Verified unless noted]

- **Router**: `createBrowserRouter`. A root layout with an error element, a shell layout for the product, and a catch-all `*` → `NotFoundPage`.
- **Feature-owned routes**: each feature exports `RouteObject[]` from `routes.ts`; `app` only decides where they mount.
- **Public routes**: login/register outside the shell (full-screen).
- **Guest routes** [Spec'd]: `PublicOnly` wrapper.
- **Protected routes** [Spec'd]: `RequireAuth` wrapper around the shell's children.
- **Dynamic routes**: `/items/:id`. An optional param (`/chat/:conversationId?`) keeps one page instance mounted across "new" → "created" transitions so in-flight work isn't interrupted.
- **Lazy loading**: `lazyPage(() => import('./pages/X'), m => m.X)` wraps `React.lazy` for named exports and adds `.preload()`; call preload on nav hover/focus.
- **Suspense placement**: a full-screen fallback at the root; a thin progress bar inside the shell so the sidebar doesn't disappear.
- **Typed paths**: a `paths` object (`shared/config/paths.ts`); never hard-code route strings.
- **Route error boundary**: catches stale-chunk failures after deploys and offers a reload.
- **Safe redirects** [Spec'd/Recommended]: only allow same-origin relative paths (start with a single `/`, not `//`, no scheme); otherwise fall back to the home route.
- **Keep routing infrastructure inside `app`**; features contribute routes but never build the router.

---

## 14. UI, Theme and Responsive Design

### Reusable recommendations

- **MUI theme setup**: `createTheme` with `cssVariables` and `colorSchemes` for light and dark; wrap with `ThemeProvider` + `CssBaseline` [Verified].
- **Design tokens**: define colors, radius, typography in the theme only. Components use tokens (`primary.main`, `text.secondary`, `action.selected`), never hex values [Verified: no hex outside the theme].
- **Typography**: self-host the font (`@fontsource`) [Verified]; use theme variants, not ad-hoc font sizes.
- **Spacing**: use the theme spacing scale (`sx={{ p: 2 }}`).
- **Light/Dark**: use `colorSchemeSelector: 'class'` so switching doesn't re-render or flash [Verified]. Offer light/dark/system [Verified in menu]. Verify contrast in both.
- **Breakpoints**: use theme breakpoints in `sx` (`{ xs, sm, md, lg }`) and `useMediaQuery(theme.breakpoints.up('md'), { noSsr: true })` for structural changes [Verified].
- **Desktop / tablet / mobile**: desktop = permanent sidebar (collapsible); below `md` = temporary Drawer + top bar [Verified]. Define tablet behavior explicitly per project [Recommended].
- **Dialogs, Drawers, Menus**: use MUI's modal components, which provide a focus trap and Esc handling. A destructive action always goes through a shared `ConfirmDialog` [Verified].
- **Focus management** [Recommended]: return focus to the trigger on close, move focus to the page heading or main region after route changes.
- **Avoid horizontal overflow**: `minWidth: 0` on flex children, wrap or `noWrap` long text, scroll code blocks and tables inside their own container, `100dvh` for full-height layouts [Verified use of `minWidth: 0` and `100dvh`].
- **Reduced motion** [Recommended, not implemented in AI Hub]: wrap transitions in `@media (prefers-reduced-motion: reduce)` or set theme transitions to zero; `disableTransitionOnChange` is already used for theme switches [Verified].

### AI Hub-specific design choices (do not copy by default)

- Material Design 3 tonal palette (purple primary), dark mode default, pill-shaped buttons, flat cards.
- Chat-app layout: sidebar with history in a content slot, centered composer, `⌘/Ctrl+K` for new chat.

---

## 15. Required UI States

Every data view needs all of these [Verified as an AI Hub convention]:

| State | Implementation | Example message |
|---|---|---|
| **Loading** | Skeletons shaped like the result; spinner only for small/unknown areas | – |
| **Empty** | `EmptyState` with icon, title, description, primary action | "No items yet. Create your first item." |
| **Error** | `ErrorState` with message from the normalizer and **Retry** (`refetch`) | "Couldn't load your items. Check your connection and try again." |
| **Success feedback** | Snackbar after a mutation | "Item saved" |
| **Disabled mutation state** | Disable the button, show an inline spinner, block double submits | "Saving…" |
| **Retry** | Offer on 5xx/network errors only; not on 4xx validation errors | "Retry" |

A data view's rendering order: `error ? ErrorState : isPending ? Skeleton : empty ? EmptyState : content` [Verified].

Message guidelines: say what happened, why if known, and what to do next; no stack traces or raw codes; keep server-provided `message` strings only when the API marks them safe to display.

---

## 16. Accessibility

- **Semantic HTML**: use `<main>`, `<nav aria-label>`, headings in order, `<form>` with submit handlers [Verified labelled navs].
- **Labels**: every input has a visible or programmatic label; every icon-only button has an `aria-label` (and a Tooltip) [Verified].
- **Keyboard navigation**: everything reachable and operable; Enter/Space activate controls; shortcuts must not hijack text input.
- **Visible focus**: never remove outlines without a replacement.
- **Escape behavior**: closes dialogs, menus, drawers; in a busy state, decide deliberately (AI Hub blocks close while a request runs [Verified]).
- **Focus trap in dialogs**: provided by MUI modals; don't bypass them.
- **Focus restoration**: after closing a dialog/drawer/menu, focus returns to the trigger (MUI default; verify when opening dialogs from unmounting items).
- **Modal ownership**: the component that opens a dialog owns its open state; avoid nested modals and avoid rendering a dialog inside an element that gets unmounted.
- **No nested buttons**: don't put a button or link inside another interactive element (e.g. action buttons inside a clickable card/list row). Use sibling elements.
- **No manual `aria-hidden` misuse**: never hide focusable content or a focused element; let the modal library handle it.
- **Color is not the only indicator**: pair status colors with text or icons (e.g. a chip with a label).
- **Contrast**: aim for WCAG AA (4.5:1 text) in both themes [Recommended; AI Hub's contrast is unverified].
- **Live regions** [Recommended]: announce streaming/async results with `aria-live="polite"`. AI Hub has only a `role="status"` typing indicator [Verified gap].
- Skip link and focus on route change [Recommended; not in AI Hub].

---

## 17. Responsive and UX Checklist

Test at **1440, 1024, 768, 390 px**, in portrait and landscape.

- [ ] No unintended horizontal overflow at any width (exceptions: code blocks, tables inside their own scroll container)
- [ ] Touch targets ≥ 44×44 px on mobile; adequate spacing between controls
- [ ] Long text (titles, names, emails, URLs) wraps or truncates without breaking layout
- [ ] Long labels in buttons, tabs, chips, selects
- [ ] Dialogs fit the viewport, scroll internally, are full-width on mobile, and keep actions reachable
- [ ] Drawers open/close, trap focus, close on Esc and after navigation
- [ ] Sticky/fixed elements don't cover content (mobile keyboard, `100dvh`)
- [ ] Keyboard-only walkthrough of the primary flow
- [ ] Loading, empty and error states visible and sensible at each width
- [ ] Light and dark mode both checked
- [ ] Slow network and offline behavior

---

## 18. AI Feature Pattern

For projects that include AI, use this **safe frontend pattern**:

```
Request → Loading → Result/Draft → User Review → Confirm → Save
```

(AI Hub itself is a chat client that streams answers; this pattern is a **[Recommended]** general approach for AI features that propose changes, not a description of AI Hub.)

Rules:

1. **AI must not change user data automatically.** Output is a *draft* until the user confirms.
2. **Generated items (e.g. todos) stay drafts** in local/transient state and are saved through the normal mutation only after confirmation.
3. **Generated plans are reviewed before saving**, with the ability to edit, remove items, or discard.
4. **Normalize AI errors** into friendly messages by category: rejected credentials, rate limit, provider outage, content failure, network. Show a Retry where useful.
5. **Render Markdown safely**: use a renderer that does not execute raw HTML (e.g. react-markdown without `rehype-raw`); never use `dangerouslySetInnerHTML` with model output; restrict link protocols.
6. **Loading, retry and rate-limit states are required**: a visible pending indicator, a Stop/Cancel when the request can be aborted, a disabled action plus message on 429.
7. **Distinguish persisted from transient state**: saved data lives in the query cache; the draft/stream buffer is local state; make the UI label drafts clearly ("Draft — not saved").
8. For streaming (as AI Hub does [Verified]): read via `fetch` + a stream reader with an `AbortController`, batch UI updates per animation frame, keep the in-progress text in local state and move the finished message into the cache.

Do not implement or document backend AI logic in the frontend guide or code.

---

## 19. Recommended Implementation Order

1. Analyze requirements and the API contract.
2. Define user flows and routes.
3. Create the frontend foundation (Vite, TS, lint rules, folder skeleton, path alias).
4. Configure providers, theme and router.
5. Implement authentication (full flow including guards, bootstrap, logout).
6. Implement the primary product workflow.
7. Add loading, empty, error and success states.
8. Add search, filters and optimistic updates.
9. Add responsive and accessibility improvements.
10. Add AI or bonus features.
11. Run QA and manual testing.
12. Prepare README and demo.

**Complete the MVP core flow before any bonus feature.** Build in dependency order, keep each step shippable, and leave `// TODO(<ID>)` markers for deferred work instead of building ahead [Verified practice].

---

## 20. Agent Workflow

Reusable prompts (replace placeholders). Always tell the agent which paths are in scope.

**Analyze before coding**
```text
You are a senior frontend engineer. Read AI-FRONTEND-ARCHITECTURE-GUIDE.md, then inspect the frontend project and the API types.
Do NOT write code. Produce: product summary, user flows, route map, state ownership, risks, MVP scope and open questions.
Do not touch backend code or env files. Stop and wait for my approval.
```

**Create an implementation spec**
```text
Using the guide's spec template, write a spec for <FEATURE> covering all template sections and the exact files to create/modify.
Do not implement. Stop for approval.
```

**Implement one feature**
```text
Implement ONLY <SPEC>. Follow the guide's architecture rules (app → features → shared).
Add all UI states (loading/empty/error/success). Use the shared API client and error helpers.
Leave TODO(<ID>) for anything out of scope. When done run build and lint, fix all issues,
then report pass/fail for each acceptance criterion and stop.
```

**Debug one issue**
```text
Reproduce <ISSUE>, find the root cause by reading the relevant code, explain it, then make the smallest fix.
Do not refactor unrelated code. Run build and lint. Describe how to verify manually.
```

**Audit a feature against acceptance criteria**
```text
Read <SPEC>. Inspect the implemented files. For each acceptance criterion give PASS / FAIL / UNVERIFIED with file evidence.
List missing states, accessibility and responsive gaps. Do not modify code.
```

**Run build and lint**
```text
Run `npm run build` and `npm run lint` in the client. Fix every error and warning caused by the current change.
Report anything pre-existing separately and do not fix it unless asked.
```

**Avoid unrelated changes**
```text
Touch only files listed in the spec. If another file needs changing, stop and ask.
Do not reformat, rename, upgrade dependencies, or modify lockfiles, server code or env files.
```

---

## 21. Quality and Handover Checklist

- [ ] `npm run build` passes
- [ ] `npm run lint` passes
- [ ] No TypeScript errors; no `any`
- [ ] No unhandled promise rejections (`void` or handle every async call)
- [ ] No secrets committed (check `.env*`, tokens, keys, test credentials)
- [ ] No API keys in source files; only `VITE_*` public config
- [ ] No unnecessary server/backend changes
- [ ] No duplicated API logic (endpoints, error mapping, 401 handling)
- [ ] Single package manager and a single lockfile
- [ ] Responsive manual testing done (see §17)
- [ ] Accessibility checks done (see §16)
- [ ] Each feature's acceptance criteria reviewed one by one
- [ ] README updated (setup, env variable names without values, scripts, structure)
- [ ] Meaningful, scoped commits (e.g. `feat(auth): login form`)
- [ ] Automated tests for critical logic [Recommended; AI Hub currently has none]

---

## 22. Patterns to Reuse and Patterns to Adapt

### Patterns verified in AI Hub

- ESLint-enforced layer boundaries: `app → features → shared`; deep imports of another feature are forbidden (`eslint.config.js`).
- Feature public API (`index.ts`) and per-feature `routes.ts`; pages never re-exported from `index.ts`.
- `lazyPage()` with `.preload()` called on hover; two Suspense fallbacks (root full-screen, shell progress bar).
- Slot-based `AppShell` (`navItems`, `content`, `footer`) so `shared` stays feature-agnostic.
- Typed `paths` object instead of hard-coded route strings.
- Route-level `errorElement` for stale-chunk failures.
- `feature/api/*.ts` → `feature/hooks/*.ts` → components; components don't call axios.
- Shared axios client with bearer request interceptor and a global 401 response interceptor that skips the login URL and de-duplicates the notification.
- Single error-normalization module (`isApiError`, `getApiError`, `getErrorStatus`, `getErrorMessage`, `getFieldErrors`).
- Central `queryKeys` factory; query defaults (`staleTime`, no focus refetch, retry only on 5xx).
- Prefix invalidation; `setQueryData` followed by invalidation; seeding the detail cache after create.
- Fallback data when a live list fails (`suggestedModels`).
- `error ? ErrorState : isPending ? skeleton : empty ? EmptyState : content` rendering order.
- Zustand `persist` with `partialize` for the session only; theme mode owned by MUI; URL as state for filters and selection.
- RHF + zod with server-error mapping to fields (409 → field, 400 → `details`, else banner/snackbar); form reset on dialog close; dismissal blocked while pending.
- Streaming recipe: `fetch` + SSE parsing, `AbortController`, per-frame batched deltas, draft in local state, optimistic message with rollback on pre-flight failure.
- Theme: CSS variables with class-based color schemes, tokens only in components, responsive drawer/rail shell with `100dvh`.
- Shared `ConfirmDialog` for destructive actions; icon buttons with `aria-label` + Tooltip.
- Planning workflow: story cards → per-story specs → `CONVENTIONS.md` → fixed handover prompt → acceptance-criteria report; `TODO(<ID>)` markers.

### Recommended improvements

*Not implemented in AI Hub. Do not describe them as existing behavior.*

- Finish the auth layer first: login, `RequireAuth`, `PublicOnly`, `/me` bootstrap with a full-screen loader, safe redirects, sign-out that clears session and query cache.
- One central `handleUnauthorized()` used by axios and any `fetch` transport; remove UI-library imports from `shared/api/client`.
- Consider an httpOnly cookie instead of `localStorage` for the token.
- Add a test runner (e.g. Vitest + Testing Library) and test parsers, error helpers, guards and optimistic rollback.
- Generate API types from the API schema; optionally validate responses with zod.
- Use `queryKeys` everywhere (no literal keys); add timeouts; pass `signal` to queries; clean up timers.
- Add `aria-live` regions, a skip link, focus handling on route change, and reduced-motion support.
- Add an in-page error boundary and distinguish chunk-load errors in `RouteError`.
- Choose a single lockfile; set `"strict": true` explicitly; consider type-aware lint rules.
- Keep schemas in one consistent location; move domain-specific components out of `shared`.
- Extend the spec template with user flow, validation, state matrix, risks and a testing checklist (as in §7).
- Keep board/story status in sync with the code.
- Unsaved-changes guard and discard confirmation for forms; debounced server search.

---

## 23. Final New-Project Checklist

- [ ] Read this guide fully
- [ ] Inspect the actual project (structure, `package.json`, lint config, existing patterns)
- [ ] Read requirements, design files and the API contract/types
- [ ] Map routes (public / guest / protected / dynamic) and user flows
- [ ] Write implementation specs using the §7 template
- [ ] Confirm state ownership for every piece of state (§10)
- [ ] Confirm loading, empty, error and success states for every view (§15)
- [ ] Plan the MVP and defer bonus features
- [ ] **Present the analysis and plan; wait for approval**
- [ ] Implement one feature at a time, within the spec's file list
- [ ] Run `npm run build` and `npm run lint` after each meaningful milestone
- [ ] Review acceptance criteria, responsive and accessibility checklists before handover
