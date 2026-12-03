# EMP-1 · Employee authentication: implementation spec

**Status:** ✅ Implemented (build + lint pass; runtime behavior not verified — no backend reachable)
**Depends on:** EMP-0
**Blocks:** EMP-2 and everything after it
**API reference:** [docs/EMPLOYEE-AUTH-API.md](../../EMPLOYEE-AUTH-API.md)
**Contract:** `Kanz-Tools-Frontend-Swagger-v1.1.yaml` (repo root) — the only source used

> **This spec was rewritten when the Swagger arrived.** The earlier version was written while the contract was unknown and is superseded on five points, listed in §13.

---

## Goal

An employee signs in with a phone number and password, is kept out of the app if their account is not an Employee, stays signed in across reloads and token rotations, can recover a forgotten password by OTP, and is signed out cleanly — deliberately or on expiry.

## User story

As an employee, I want to sign in on my phone and stay signed in through a shift, so that I can reach my work without re-entering credentials, and recover access myself if I forget my password.

## User flow

1. A signed-out employee opening any protected URL is redirected to `/login?redirect=<intended path>`.
2. They enter **phone + password**. Those are the only two fields the contract defines.
3. Wrong credentials → an inline message on the form. No toast, no redirect, no sign-out loop.
4. A valid but non-Employee account (CLIENT / PROVIDER / ADMIN) → access-denied message, **no session stored**, no redirect elsewhere.
5. A valid Employee → session stored, navigate (replace) to the validated `redirect` or `/`.
6. On a later visit the persisted session is read synchronously — no bootstrap request, no loading screen.
7. When the access token expires, the next protected request refreshes transparently and replays once.
8. When refresh fails, the session and cache are cleared, **one** notice is shown, and they land on `/login`.
9. Sign out clears everything and returns to `/login`, even if the server call fails.
10. Forgot password: `/forgot-password` → OTP → `/reset-password` → success → `/login`.

## Scope

**In:** login; Employee-role validation; forgot password; verify reset OTP; resend OTP (PASSWORD_RESET only); reset password; refresh-token rotation with single-flight; logout; session storage; bearer handling; one 401 handler and one session-expired message; `RequireAuth`; `PublicOnly`; `safeRedirect`; auth routes and placeholder UI; loading, validation, server-error and success states.

**Out:** registration and registration OTP (`POST /auth/register`, `POST /auth/verify-otp` — employee accounts are created by an administrator via `POST /admin/employees`); `/account/me`; password change while signed in; roles beyond the `EMPLOYEE` gate; `employeeType`; Delivery Tasks; Condition Reports; insurance; payouts; profile; orders; notifications; catalog; any Client, Provider, Admin or Dashboard surface.

## Acceptance criteria

**Login and role**
- [x] `/login` accepts phone + password only, validated against Swagger constraints
- [x] Role is checked **before** anything reaches the session store
- [x] Missing, `null` or empty `roles` is treated as not-an-Employee
- [x] A non-Employee sees access-denied, gets no session, and is not redirected to another app
- [x] `INVALID_CREDENTIALS` shows inline and does not trigger the expired-session flow
- [x] `PHONE_NOT_VERIFIED` and `ACCOUNT_DISABLED` have dedicated messages
- [x] 429 surfaces `Retry-After`

**Guards and navigation**
- [x] `RequireAuth` redirects guests to `/login?redirect=<pathname+search>`
- [x] `PublicOnly` redirects signed-in employees away from the auth pages
- [x] `safeRedirect` accepts only same-origin relative paths; rejects `//host`, schemes, backslashes and control characters
- [x] Post-login navigation uses `replace`
- [x] No route or redirect points at a path that does not exist

**Session and tokens**
- [x] Session holds only `accessToken`, `refreshToken`, `user`, `tokenType`, `expiresIn`
- [x] `partialize` persists the session only — never actions, never the `sessionExpired` flag
- [x] Bearer is attached to protected requests only, never to a public auth endpoint
- [x] The refresh token is never sent as a Bearer token
- [x] At most one refresh is in flight; concurrent 401s await the same promise
- [x] Each request is replayed **exactly once**; no loop is possible
- [x] The rotated pair is persisted **before** any retry
- [x] Login, refresh and logout are excluded from refresh-and-retry
- [x] Failed refresh → clear session, clear cache, one notice, navigate to login
- [x] Logout signs out locally even when the server call fails
- [x] No token, password or reset token is logged

**Password reset**
- [x] Forgot-password does not reveal whether the phone is registered
- [x] OTP input is six digits, `inputMode="numeric"`, `autoComplete="one-time-code"`
- [x] Resend sends `purpose: "PASSWORD_RESET"` and can never send `REGISTER`
- [x] Resend is disabled with a visible countdown from `resendAvailableIn`
- [x] `OTP_INVALID` / `OTP_EXPIRED` / `OTP_ALREADY_USED` / `OTP_ATTEMPTS_EXCEEDED` each get specific copy
- [x] `phone` and `resetToken` are in memory only — never URL, storage or logs
- [x] A reload of the OTP or reset page redirects back to `/forgot-password`
- [x] Reset creates no session; success screen then navigation to login

**UI**
- [x] Real `<label>`s; one `<h1>` per page; `aria-describedby` on field errors; `role="alert"` on form errors
- [x] Submit disabled while pending; duplicate submission impossible
- [x] `min-h-11` touch targets; `min-h-dvh`; responsive at ~390 px
- [x] Enter submits; the flow is keyboard-operable
- [x] Error display driven by `error.code`; `requestId` shown on 5xx
- [x] No GreenAPI reference anywhere

## Proposed frontend routes

*Frontend routes. Not backend endpoints.*

| Path | Guard | Page |
|---|---|---|
| `/login` | `PublicOnly` | `LoginPage` (lazy) |
| `/forgot-password` | `PublicOnly` | `ForgotPasswordPage` (lazy) |
| `/forgot-password/verify-otp` | `PublicOnly` | `VerifyPasswordResetOtpPage` (lazy) |
| `/reset-password` | `PublicOnly` | `ResetPasswordPage` (lazy) |
| `/` | `RequireAuth` | `SignedInPlaceholder` — **temporary, replaced in EMP-2** |

## API endpoints

Seven, exactly as documented. Full detail in [EMPLOYEE-AUTH-API.md §1](../../EMPLOYEE-AUTH-API.md).

| Method | Path | Auth |
|---|---|---|
| POST | `/auth/login` | public |
| POST | `/auth/forgot-password` | public |
| POST | `/auth/forgot-password/verify-otp` | public |
| POST | `/auth/resend-otp` | public |
| POST | `/auth/reset-password` | public |
| POST | `/auth/refresh-token` | public (token in body) |
| POST | `/auth/logout` | Bearer + token in body |

## Request payloads · Response types

See [EMPLOYEE-AUTH-API.md §2](../../EMPLOYEE-AUTH-API.md). Contract types in `src/shared/types/api.ts`; auth request types in `src/features/auth/types.ts`.

## Validation rules

Only Swagger-confirmed rules. **No phone regex. No password complexity rule.**

| Field | Rule |
|---|---|
| `phone` | required, 8–30 characters |
| `password` (login) | required, max 72 — **no minimum** |
| `otp` | required, exactly `^\d{6}$` |
| `newPassword` | required, 8–72 |
| `passwordConfirmation` | required, max 72, equal to `newPassword` |
| `resetToken` / `refreshToken` | max 2048 |
| `purpose` | literal `PASSWORD_RESET` |

## State ownership

| State | Home |
|---|---|
| `{ accessToken, refreshToken, user, tokenType, expiresIn }` | Zustand `persist` + `partialize` (`shared/stores/sessionStore.ts`) |
| `sessionExpired` flag | Same store, **not persisted** |
| `phone`, `resetToken`, OTP timings | Zustand **in-memory only** (`features/auth/stores/passwordResetStore.ts`) |
| Form values and errors | React Hook Form |
| `redirect` target | URL query param |
| Banner/notice visibility, resend countdown | Local `useState` |

No React Query **queries** exist in this spec — Auth is mutations only, so `queryKeys` needed no new entries.

## Loading state

Submit buttons disable and relabel while pending. Lazy pages fall back to `LoadingScreen` via the root Suspense boundary. **There is no bootstrap loader**, because there is no bootstrap request (§13 C3).

## Empty state

Not applicable — every screen in this spec is a form.

## Error state

Driven by `error.code`, with frontend-owned Arabic copy. Field details map onto fields via `setError`; unmatched details go to the form banner. `requestId` is shown on 5xx. Retry is offered for 5xx and network only. See [EMPLOYEE-AUTH-API.md §10](../../EMPLOYEE-AUTH-API.md).

## Success feedback

| Action | Feedback |
|---|---|
| Login | Navigation to the landing route |
| Forgot password | Navigation to the OTP page |
| Verify OTP | Navigation to the reset page |
| Resend OTP | `role="status"` confirmation + restarted countdown |
| Reset password | Dedicated success screen + link to login |
| Logout | Navigation to login |

## Responsive behavior

Mobile-first, single centred column, `max-w-sm`, comfortable at 390 px with no horizontal overflow. `min-h-dvh` rather than `100vh` so the on-screen keyboard cannot push the submit button out of reach. Touch targets `min-h-11`.

## Accessibility requirements

Real `<label>` per input; one `<h1>` per page; `aria-invalid` and `aria-describedby` on failing fields; `role="alert"` for form errors and `role="status"` for confirmations; visible focus ring (`:focus-visible` in `global.css`); full keyboard operation with Enter submitting; `autoComplete` set per field (`username`, `current-password`, `new-password`, `one-time-code`).

**RTL:** the document is `lang="ar" dir="rtl"`. Components use logical utilities (`text-start`, `ps-*`, `ms-*`). Inherently Latin values — phone numbers, OTP codes, role names — are marked `dir="ltr"` individually.

## Optimistic update decision

**None anywhere in this spec.** Authentication state is the server's to decide; an optimistic session would be a lie with security consequences. Refresh persists only after the server confirms rotation.

## Risks

| Risk | Mitigation |
|---|---|
| **Concurrent refresh → `TOKEN_REUSED` → every session revoked** | Single-flight promise; refresh on an interceptor-free client; no refresh hook exists |
| Refresh loop | Each request replayed exactly once; login/refresh/logout excluded |
| Logout after token expiry rotating away its own body token | `skipAuthRefresh: true` on logout |
| Toast storm on a burst of 401s | Latched single `handleSessionExpired()` |
| Open redirect via `?redirect=` | `safeRedirect` allowlist |
| Non-Employee getting an Employee session | Role checked before the store is written; empty/absent `roles` rejected |
| Reset token leaking | In memory only; never URL, storage or log |
| `localStorage` XSS exposure | Accepted and documented ([§8](../../EMPLOYEE-AUTH-API.md)); no cookie option in the contract |
| Inventing contract details | Every constraint traced to the Swagger; ambiguities listed, not guessed |

## Manual testing checklist

Needs a live backend and an Employee account — see §14.

- [ ] Employee login succeeds and lands on `/`
- [ ] A valid CLIENT / PROVIDER / ADMIN is rejected with access-denied and gets no session
- [ ] Invalid credentials → inline only; phone-not-verified; disabled account; 429 with wait
- [ ] Protected URL while signed out → `?redirect=` honoured after login
- [ ] `?redirect=https://evil.example` and `?redirect=//evil.example` are ignored
- [ ] Reload keeps the session; no content flash
- [ ] Forgot password → OTP → reset → login
- [ ] Invalid, expired and already-used OTP; attempts exceeded; resend cooldown counts down
- [ ] Reload on the OTP and reset pages returns to `/forgot-password`
- [ ] Refresh rotation replaces **both** tokens
- [ ] Several concurrent 401s produce **one** refresh request
- [ ] Failed refresh → exactly one notice, back to login
- [ ] Logout works; logout with the server unreachable still signs out
- [ ] No GreenAPI request in the network panel
- [ ] 390 px, RTL rendering, keyboard-only, visible validation errors

## Expected files

**Created — shared:** `types/api.ts`, `stores/sessionStore.ts`, `api/authBridge.ts`, `api/errorMessages.ts`, `lib/safeRedirect.ts`, `lib/useCountdown.ts`

**Created — `features/auth`:** `api/authApi.ts`; `hooks/{useLogin,useForgotPassword,useVerifyPasswordResetOtp,useResendOtp,useResetPassword,useLogout}.ts`; `schemas/authSchemas.ts`; `stores/passwordResetStore.ts`; `lib/formErrors.ts`; `components/{LoginForm,RequireAuth,PublicOnly,FormField,FormErrorAlert,AuthPageLayout}.tsx`; `pages/{LoginPage,ForgotPasswordPage,VerifyPasswordResetOtpPage,ResetPasswordPage}.tsx`; `types.ts`; `errors.ts`

**Created — app/docs:** `app/setupAuthBridge.ts`, `app/components/SignedInPlaceholder.tsx`, `docs/EMPLOYEE-AUTH-API.md`

**Modified:** `shared/api/{client,errors}.ts`, `shared/config/{env,paths}.ts`, `shared/components/{LoadingScreen,ErrorState,EmptyState}.tsx`, `shared/styles/global.css`, `index.html`, `app/{App.tsx,router/router.tsx}`, `app/components/{NotFoundPage,RouteError}.tsx`, `features/auth/{routes.ts,index.ts}`

**Deleted:** `app/components/FoundationPlaceholder.tsx`

**No dependency was added or changed.**

## Out of scope

Registration · registration OTP · password change while signed in · refresh-token *scheduling* (refresh is reactive only) · roles beyond the Employee gate · `employeeType` · `/account/me` · Delivery Tasks · Condition Reports · insurance · payouts · profile · orders · notifications · catalog · Client / Provider / Admin / Dashboard · tests (no framework exists; EMP-6).

## §13 — What this spec supersedes

| # | Earlier claim | Now |
|---|---|---|
| C1 | "Password reset, OTP, refresh-token rotation, roles" listed as out of scope | Reset, OTP and rotation are **in** EMP-1. Roles remain out, except the Employee gate. |
| C2 | Login fields "TBD"; blocked on Q2/Q3 | Confirmed: `phone` + `password` |
| C3 | Startup `/me` bootstrap with a full-screen loader | **Removed.** No Employee `/me` exists; `user` comes from `AuthSession` |
| C4 | "Prefer an httpOnly cookie if the API supports it" | It does not — tokens come in the body. `localStorage` + documented risk |
| C5 | Post-login lands on `/orders` | `/orders` does not exist. Lands on `/`, a temporary placeholder |

It also supersedes **EMPLOYEE-FLOW.md §4.4**, which deferred password reset pending gap G11: it is implemented here.

## §14 — Verification status

| Check | Result |
|---|---|
| `npx tsc -b` | ✅ pass |
| `npm run lint` | ✅ pass |
| `npm run build` | ✅ pass — pages split into their own chunks |
| Runtime behavior | ❌ **NOT VERIFIED** — no backend reachable from this environment and no Employee account available |

Everything in the manual checklist above is unverified for that reason. None of it should be treated as working until tested against a live API.

## Open questions

Thirteen Swagger ambiguities are catalogued in [EMPLOYEE-AUTH-API.md §12](../../EMPLOYEE-AUTH-API.md). The ones most likely to change code:

- **A1** — is `roles` always returned on login? The whole Employee gate rests on it.
- **A5** — is proactive (pre-expiry) refresh wanted, or is reactive-on-401 correct?
- **A11** — does a password reset revoke existing sessions?
- **A12** — will `employeeType` (`DELIVERY` / `ADMINISTRATION`) be returned at login? EMP-2 may need it.
- **A13** — does the server tolerate logout with an already-expired access token?
