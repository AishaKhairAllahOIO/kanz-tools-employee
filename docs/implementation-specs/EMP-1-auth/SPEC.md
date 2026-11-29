# EMP-1 · Employee authentication: implementation spec

**Status:** 🔒 Blocked — do not start
**Depends on:** EMP-0
**Blocked by:** Q2 (credential fields), Q3 (token mechanics), Q10 (error envelope), D6 (landing route)
**Blocks:** EMP-2, EMP-3, EMP-4, EMP-5

> **Do not implement this spec until Q2 and Q3 are answered.** A login form built against guessed fields is throwaway work, and a session store built around a guessed token shape spreads that guess through the interceptor, the guards and the cache.

---

## Goal

An employee can sign in, stay signed in across a reload, be kept out of protected routes when they are not signed in, and be signed out cleanly when their session ends.

## User story

As an employee, I want to sign in on my phone and stay signed in, so that I can get to my assigned orders without re-entering credentials every time I open the app.

## User flow

1. A signed-out employee opens any protected URL and is redirected to `/login?redirect=<intended path>`.
2. They enter their credentials. **Fields: TBD — API contract not available yet.**
3. Invalid credentials → an inline error on the form. No toast, no redirect, no sign-out loop.
4. Valid credentials → the session is stored and they land on the validated `redirect`, or the default landing route (D6).
5. On a later visit with a stored session, a full-screen loader shows while the session is re-validated, then the app renders.
6. If the session has expired, they see one warning and are returned to `/login`, with the intended URL preserved.
7. Sign out clears the session and the query cache and returns them to `/login`.

## Scope

**In:** login page and form, login mutation, session store, auth bootstrap, `RequireAuth`, `PublicOnly`, safe redirect, sign-out, the bearer request interceptor, the single global 401 handler, removal of `FoundationPlaceholder`.

**Out:** registration (employees are created in the Dashboard), password reset, OTP, "remember me", biometric unlock, role or permission handling beyond signed-in / signed-out.

## Acceptance criteria

- [ ] `FoundationPlaceholder.tsx` is deleted and the `/` index route resolves to the real redirect
- [ ] A signed-out employee hitting a protected route lands on `/login` with the intended path in `?redirect=`
- [ ] A signed-in employee hitting `/login` is redirected away from it
- [ ] Invalid credentials show an inline message; the global expired-session flow does **not** fire
- [ ] A successful sign-in honours a safe `redirect`, and ignores an unsafe one (absolute URL, `//host`, scheme) in favour of the default
- [ ] The session survives a page reload
- [ ] While the session is being re-validated on startup, a full-screen loader shows — protected content never flashes
- [ ] Every authenticated request carries the auth header
- [ ] A 401 on a non-auth request clears the session and the query cache, shows exactly **one** warning, and redirects to login
- [ ] Sign out clears the session and the query cache; the back button cannot reach a protected page
- [ ] Submit is disabled while pending; double submission is impossible
- [ ] No token, password or auth response is ever logged
- [ ] Works at 390 px; the whole flow is keyboard-operable

## Proposed frontend routes

*Frontend routes only — these are not backend endpoints.*

| Path | Guard | Page |
|---|---|---|
| `/login` | guest-only (`PublicOnly`) | `LoginPage`, full-screen, outside any shell |
| `/` | protected | redirect to the landing route (D6) |

## API endpoints

| Capability | Method | Path | Notes |
|---|---|---|---|
| Sign in | TBD — API contract not available yet. | TBD — API contract not available yet. | Q2, Q3 |
| Current employee (bootstrap) | TBD — API contract not available yet. | TBD — API contract not available yet. | Q3 |
| Sign out (only if the API is stateful) | TBD — API contract not available yet. | TBD — API contract not available yet. | Q3 |

## Request payloads

TBD — API contract not available yet. *(The planning image says "login: name, phone", which is not a credential pair. Q2.)*

## Response types

TBD — API contract not available yet. *(Expected to carry a token and an employee identity; the shape, field names and token type are unconfirmed. Q3.)*

## Validation rules

| Field | Rule | Message |
|---|---|---|
| TBD — API contract not available yet. | Mirror the server's confirmed rules only | Written once the fields are known |

Zod mirrors known server rules for fast feedback. The server stays authoritative. Do not invent a password length or a phone format.

## State ownership

| State | Home |
|---|---|
| `{ token, employee }` | Zustand, `persist` + `partialize` — the only global client state |
| Current-employee bootstrap | React Query, `queryKeys.session` |
| Form values and errors | React Hook Form |
| `redirect` target | URL query param |
| Password visibility toggle | Local `useState` |

**Never** copy the session into component state, and never persist anything beyond `{ token, employee }`.

## Loading state

Full-screen `LoadingScreen` while the startup session check is pending. Inline spinner plus a disabled button on the submit control.

## Empty state

Not applicable — the login page is a form.

## Error state

| Case | Treatment |
|---|---|
| 401 on the login endpoint | Inline form message. Never the global flow. |
| 400 validation | Field errors via `setError`; unmapped details go to a form-level banner |
| Network / timeout | "Can't reach the server" + Retry |
| 5xx | "Something went wrong on our side" + Retry |
| 429 | "Too many attempts, try again shortly"; disable submit briefly |

## Success feedback

Navigation to the landing route is the feedback. No success toast on sign-in.

## Responsive behavior

Single column, centered, max ~400 px wide. Full-width inputs with `min-h-11` targets. The layout must not jump when the on-screen keyboard opens — use `min-h-dvh`, not `100vh`.

## Accessibility requirements

Real `<label>` on every input; `autoComplete` attributes once the fields are known; errors linked to their field via `aria-describedby`; the form-level error in a `role="alert"`; a single `<h1>`; submit reachable by keyboard and triggered by Enter.

## Optimistic update decision

**None.** Authentication is never optimistic.

## Risks

| Risk | Mitigation |
|---|---|
| Credential fields are guessed | Hard block on Q2 |
| `localStorage` is XSS-exposed | Ask for an httpOnly cookie (Q3); if a bearer token is unavoidable, document the risk |
| Duplicate 401 toasts | One `handleUnauthorized()` with a module flag reset when the session clears |
| Redirect used as an open redirect | `safeRedirect()` accepts only same-origin relative paths: a single leading `/`, not `//`, no scheme |
| Expiry handled in two transports | Exactly one handler, imported by every transport |

## Manual testing checklist

- [ ] Protected URL while signed out → `/login?redirect=…`
- [ ] Wrong credentials → inline error only
- [ ] Correct credentials → lands on the redirect target
- [ ] `?redirect=https://evil.example` → ignored, default used
- [ ] Reload → still signed in; no content flash
- [ ] Token removed from storage, then act → one warning, back to login
- [ ] Sign out → back button cannot reach a protected page
- [ ] Double-click submit → one request
- [ ] Offline submit → network error with Retry
- [ ] 390 px; keyboard-only; screen-reader labels

## Expected files

| Action | Path |
|---|---|
| create | `src/features/auth/pages/LoginPage.tsx` |
| create | `src/features/auth/components/LoginForm.tsx` |
| create | `src/features/auth/components/{RequireAuth,PublicOnly}.tsx` |
| create | `src/features/auth/api/auth.ts` |
| create | `src/features/auth/hooks/{useLogin,useCurrentEmployee,useSignOut}.ts` |
| create | `src/features/auth/validation/loginSchema.ts` |
| create | `src/shared/stores/sessionStore.ts` |
| create | `src/shared/api/handleUnauthorized.ts` |
| create | `src/shared/lib/safeRedirect.ts` |
| create | `src/shared/types/api.ts` *(from the real contract)* |
| modify | `src/features/auth/{routes.ts,index.ts}` |
| modify | `src/shared/api/{client.ts,errors.ts,queryKeys.ts}` |
| modify | `src/app/router/router.tsx` |
| delete | `src/app/components/FoundationPlaceholder.tsx` |

## Out of scope

Registration · password reset · OTP · refresh-token rotation · roles and permissions · multi-account switching · biometric unlock.

## Open questions

- **Q2** — exact credential fields and their validation rules.
- **Q3** — token type and header scheme, lifetime and refresh, whether a "current employee" endpoint exists, whether sign-out is a server call, whether an httpOnly cookie is possible.
- **Q10** — the error envelope and the 400 validation-detail shape.
- **D6** — does the employee land on orders or on profile after sign-in?
