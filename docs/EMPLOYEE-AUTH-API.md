# Employee Auth — API integration reference

**Repository:** `kanz-tools-employee` (Employee frontend only)
**Spec:** EMP-1 Authentication
**Status:** Implemented
**Last updated:** 2026-11-29

---

## 0. Provenance

**The only source used was `Kanz-Tools-Frontend-Swagger-v1.1.yaml` in this repository's root.**

- **No backend repository was accessed**, read, inspected or modified at any point.
- The Swagger file itself was **not modified**.
- Nothing in this document or in the code is inferred from backend implementation, from an older API assumption, or from a guess. Where the contract is silent, this document says so.
- Documented base path: **`/api/v1`**. The `servers` entry (`https://api.kanz-tools.example.com/api/v1`) is explicitly labelled a placeholder in the spec, so no absolute URL is hard-coded in the frontend.

---

## 1. Implemented endpoints

Seven endpoints. Every path, method, field name and constraint below is copied from the Swagger.

| # | Endpoint | Auth | Client used | Frontend caller |
|---|---|---|---|---|
| 1 | `POST /auth/login` | `security: []` | `publicClient` | `useLogin` |
| 2 | `POST /auth/forgot-password` | `security: []` | `publicClient` | `useForgotPassword` |
| 3 | `POST /auth/forgot-password/verify-otp` | `security: []` | `publicClient` | `useVerifyPasswordResetOtp` |
| 4 | `POST /auth/resend-otp` | `security: []` | `publicClient` | `useResendOtp` |
| 5 | `POST /auth/reset-password` | `security: []` | `publicClient` | `useResetPassword` |
| 6 | `POST /auth/refresh-token` | `security: []` | `publicClient` | the interceptor only — no hook |
| 7 | `POST /auth/logout` | `BearerAuth` | `apiClient` | `useLogout` |

### Deliberately not implemented

`POST /auth/register` and `POST /auth/verify-otp` (registration — employee accounts are created by an administrator via `POST /admin/employees`), `GET /account/me` (see §9), and every Delivery Task, Condition Report, insurance, payout, catalog, order, payment, Provider and Admin endpoint in the contract.

---

## 2. Request and response types

Contract types live in `src/shared/types/api.ts` (the shared layer needs them). Auth request bodies live in `src/features/auth/types.ts`.

Every request schema in the Swagger is **`additionalProperties: false`** — sending one extra field is a 400. The interfaces are therefore exact, not permissive.

### Requests

| Endpoint | Body | Constraints (the only ones that exist) |
|---|---|---|
| login | `{ phone, password }` | `phone` 8–30; `password` **max 72, no minimum** |
| forgot-password | `{ phone }` | `phone` 8–30 |
| verify-otp | `{ phone, otp }` | `otp` matches `^\d{6}$` |
| resend-otp | `{ phone, purpose }` | `purpose` ∈ `REGISTER \| PASSWORD_RESET`; this app sends **only** `PASSWORD_RESET` |
| reset-password | `{ resetToken, newPassword, passwordConfirmation }` | `resetToken` max 2048; `newPassword` 8–72; `passwordConfirmation` max 72 |
| refresh-token | `{ refreshToken }` | max 2048, **in the body** |
| logout | `{ refreshToken }` | max 2048, body + `Authorization` header |

**No phone format regex and no password complexity rule exist in the contract, so none is implemented.** The Zod schemas in `src/features/auth/schemas/authSchemas.ts` enforce exactly the table above plus non-empty required fields and the client-side `newPassword === passwordConfirmation` check.

### Responses

Success envelope `{ data, meta }`; `meta` is only used by paginated lists, which Auth has none of.

| Type | Fields | Notes |
|---|---|---|
| `AuthSession` | `user`, `accessToken`, `refreshToken`, `tokenType`, `expiresIn?` | Returned by login **and** refresh |
| `User` | `id`, `fullName`, `phone`, `isPhoneVerified`, `accountStatus`, `roles?`, `providerProfile?`, `createdAt?` | |
| `OtpSentResponse` | `message`, `phone?`, `expiresIn`, `resendAvailableIn` | forgot-password, resend-otp |
| `PasswordResetTokenResponse` | `resetToken`, `expiresIn` | verify-otp |
| `MessageData` | `message?` | reset-password, logout |

---

## 3. Employee-role validation

`POST /auth/login` is **shared by the whole platform**. The Swagger places no role restriction on it, so a valid CLIENT, PROVIDER or ADMIN authenticates successfully against this endpoint. Keeping them out of the Employee app is therefore the frontend's job; the endpoints themselves remain protected server-side by `x-roles`.

Implemented in `useLogin`, **before anything reaches the session store**:

```
const roles = session.user.roles ?? []
if (!roles.includes('EMPLOYEE')) { clearSession(); throw new EmployeeRoleError() }
```

- **`roles` is optional in the contract.** Missing, `null` and `[]` are all treated as "not an Employee". Absence of proof is not proof.
- On failure: **no session is stored**, a clear access-denied message is shown on the login form, and there is **no redirect to another application**.
- The check runs inside `mutationFn`, so the store is never written even momentarily.

---

## 4. OTP flow, expiry and resend cooldown

```
/forgot-password  ──POST /auth/forgot-password──▶  OtpSentResponse { expiresIn, resendAvailableIn }
       │
       ▼
/forgot-password/verify-otp  ──POST /auth/forgot-password/verify-otp──▶  { resetToken, expiresIn }
       │                     ──POST /auth/resend-otp (PASSWORD_RESET)──▶  new OtpSentResponse
       ▼
/reset-password   ──POST /auth/reset-password──▶  { message }  → success screen → /login
```

- **The OTP is six digits, single-use, and documented as valid for 300 seconds.** The reset token's documented lifetime is 600 seconds, the resend cooldown 60.
- The spec calls those numbers **"proposed"**, so none of them is hard-coded. `expiresIn` and `resendAvailableIn` are read from each response.
- **Forgot-password never reveals whether a phone is registered.** The UI does not infer existence from a success response either; the copy says a code is on its way *if* the number has an account.
- The resend button is disabled with a visible second-by-second countdown driven by `resendAvailableIn`. A 429 carrying `Retry-After` re-arms the countdown with the server's value.
- The countdown is deadline-based, so a backgrounded mobile tab with throttled timers still shows the correct remaining time.

### Flow state is held in memory only

`phone` and `resetToken` live in `src/features/auth/stores/passwordResetStore.ts` — a plain Zustand store with **no `persist`**.

They are never written to `localStorage` or `sessionStorage`, never placed in the URL, and never logged. `resetToken` authorizes a password change: in a URL it would leak through history, referrers and screenshots; in storage it would outlive the flow on a shared phone.

The cost is that a reload loses it. That is handled, not worked around: `/forgot-password/verify-otp` requires `phone` and `/reset-password` requires `resetToken`, and either page redirects to `/forgot-password` when its prerequisite is missing.

---

## 5. Reset-token behavior

- The reset token is **not an access token**. The Swagger: "Not an access token; can only authorize password reset."
- It is sent only to `POST /auth/reset-password` and nowhere else, never as a Bearer token, and never stored in the session.
- **No session is created by a password reset.** The endpoint returns only a message. The employee is shown a success screen and signs in with the new password.
- The in-memory reset state is cleared on success so a spent token cannot be replayed from that tab.
- `RESET_TOKEN_INVALID` (401) is surfaced as "start the recovery process again".

---

## 6. Refresh-token rotation and single-flight

### What the contract says

> "On success, the submitted refresh token is invalidated and a new accessToken and refreshToken are returned. The client must replace both stored tokens with the newly returned pair."

And, on `TOKEN_REUSED`: *"A rotated refresh token was reused; **every session of the user is revoked**."*

That second sentence is why this is built the way it is. Two concurrent refreshes would send the same token twice, the second would return `TOKEN_REUSED`, and the employee would be signed out of **every device** mid-shift.

### The design

Two Axios instances rather than one with a list of exempt URLs (`src/shared/api/client.ts`):

| Instance | Interceptors | Used by |
|---|---|---|
| `publicClient` | **none** | all six `security: []` endpoints, including refresh |
| `apiClient` | Bearer request + 401 refresh-and-retry | logout, and every future protected endpoint |

Because the refresh call runs on `publicClient`, **a 401 from refresh cannot re-enter the refresh interceptor**. The recursion is impossible structurally, not by a guard that someone could later delete.

### Single-flight algorithm

In `src/shared/api/authBridge.ts`:

1. The 401 interceptor skips entirely when `skipAuthRefresh` is set, or the request was already replayed → genuine 401 → `handleSessionExpired()`.
2. It marks the request replayed, so a request is retried **exactly once** and can never loop.
3. `ensureFreshSession()` returns the module-level in-flight promise when one exists; otherwise it starts one. **At most one refresh request is ever in flight**, and every concurrent 401 awaits the same promise.
4. On success the rotated pair is written to the store **before the promise resolves**, so every waiter replays with the new token and never the dead one.
5. On failure (`TOKEN_INVALID`, `TOKEN_EXPIRED`, `TOKEN_REUSED` — all 401) the session is cleared, the React Query cache is cleared, **one** notice is shown, and the app navigates to `/login`.

### Crossing the layer boundary

ESLint forbids `shared` importing `features`. The interceptor lives in `shared`; the refresh API function lives in `features/auth`. Resolved by dependency injection rather than by weakening the rule:

- `shared/api/authBridge.ts` owns the **mechanism** (sequencing, persistence ordering, the single expiry handler).
- `app/setupAuthBridge.ts` injects the **implementation** (`refreshSession` from `features/auth`, plus navigation via `router.navigate`), once, at module scope before the first render.

`app` may import from `features`, so the direction stays `app → features → shared`.

### Exclusions

`/auth/login`, `/auth/refresh-token` and `/auth/logout` are excluded from refresh-and-retry and from the expired-session handler. Login and refresh are on `publicClient`, which has no interceptor at all. Logout passes `skipAuthRefresh: true` — **if its access token has expired we must not refresh first**, because rotation would invalidate the very refresh token logout is about to send in its body.

### Exactly one session-expired message

`handleSessionExpired()` is the single handler, imported by every transport. It latches: ten simultaneous failures produce one notice and one navigation. The latch re-arms on a successful login, refresh or sign-out.

The notice itself is a non-persisted `sessionExpired` flag on the session store. `LoginPage` reads it in a lazy `useState` initialiser (a pure read, safe under StrictMode's double invocation) and clears it in an effect.

---

## 7. Logout behavior

`POST /auth/logout` sends `{ refreshToken }` in the body with `Authorization: Bearer <accessToken>`, and revokes that refresh token server-side.

**Signing out never depends on the server answering.** The local teardown runs in `onSettled` — success and failure alike:

1. clear the session store
2. clear the React Query cache
3. navigate to `/login`

An employee in the field with no signal still gets to leave the app. No token is logged at any point.

---

## 8. Session storage decision and its risk

The session holds exactly `accessToken`, `refreshToken`, `user`, `tokenType`, `expiresIn` — nothing else. It is persisted to `localStorage` via Zustand `persist` + `partialize`, so actions and the transient `sessionExpired` flag are never written.

**The risk, stated plainly:** `localStorage` is readable by any script running on this origin, so a successful XSS would expose both tokens.

**Why it is accepted:** the API returns both tokens in the response body (`AuthSession`). An httpOnly cookie is not on offer in this contract — the frontend has to hold the tokens itself. The alternative, memory-only storage, would sign the employee out on every reload and every tab restore, which is unworkable on a phone during a shift.

**Mitigations in place:** nothing beyond the session is persisted; no token is ever logged, put in a URL, or sent as a Bearer token to a public endpoint; access tokens are short-lived with server-side rotation on refresh; a reused refresh token revokes everything server-side.

**Revisit if** the backend adds a cookie-based session.

---

## 9. `/account/me` — why it is not used

`GET /account/me` exists in the Swagger but is declared **`x-roles: [CLIENT]`** and tagged `Client`. It is **not confirmed as an Employee endpoint** and is not called anywhere in this codebase.

**No Employee current-user endpoint was invented.** `/employee/me` does not exist and was not created.

Consequently there is **no startup bootstrap request** and no bootstrap loading screen. `user` comes from the `AuthSession` returned by login, and is refreshed on every successful token rotation (refresh returns a full `AuthSession`, including `user`). A stale or revoked session is detected by the first protected request's 401, which either refreshes transparently or signs the employee out.

> This supersedes the EMP-1 spec and architecture §10, which both prescribed a `/me` bootstrap while the contract was unknown.

---

## 10. Error codes and statuses

The error envelope is `{ error: { code, message, details[], context, requestId } }`.

**Behavior branches on `error.code`, never on message text** — the Swagger's own instruction. All parsing lives in `src/shared/api/errors.ts`; no component inspects an Axios error.

**The server's `message` is never rendered.** The contract does not state that it is localized or safe for end users, so every string the employee reads is frontend-owned, keyed by code, in `src/shared/api/errorMessages.ts`. The server message is parsed and kept for diagnostics only.

| Status | Codes | Frontend behavior |
|---|---|---|
| 400 | `BAD_REQUEST` | Generic message; usually a client bug |
| 401 (login) | `INVALID_CREDENTIALS` | Inline form message. **Not** treated as session expiry. |
| 401 (protected) | `UNAUTHORIZED` | One refresh attempt, then sign out with one notice |
| 401 (refresh) | `TOKEN_INVALID`, `TOKEN_EXPIRED`, `TOKEN_REUSED` | Sign out immediately |
| 401 (reset) | `RESET_TOKEN_INVALID` | Restart the recovery flow |
| 403 | `FORBIDDEN` | No-access state. **Never signs the user out.** |
| 403 (login) | `PHONE_NOT_VERIFIED`, `ACCOUNT_DISABLED` | Dedicated messages pointing at the administration |
| 422 | `VALIDATION_ERROR` | `details[]` mapped onto fields via `setError` |
| 422 (OTP) | `OTP_INVALID`, `OTP_EXPIRED`, `OTP_ALREADY_USED` | Specific message; expired/used steer toward resend |
| 429 | `TOO_MANY_REQUESTS`, `OTP_ATTEMPTS_EXCEEDED` | Respect `Retry-After`; show the wait and disable the action |
| 5xx | `INTERNAL_ERROR` | Message + retry + **`requestId` shown so it can be reported** |
| — | network / timeout | "Can't reach the server" + retry |

**No 4xx is ever auto-retried.** The React Query default retries only 5xx and network errors, capped at two; mutations never auto-retry.

`requestId` is read from the body and falls back to the `X-Request-Id` header. It is displayed only for server faults, where it is the one thing that makes a bug report actionable.

---

## 11. GreenAPI boundary

**GreenAPI — or any other OTP delivery provider — is a backend-only responsibility.**

The frontend:

- does not call GreenAPI, directly or indirectly
- has no GreenAPI package, credential, API key or `VITE_GREEN_API_*` variable
- contains no GreenAPI URL or reference anywhere in source, config or documentation

OTP delivery is entirely behind the four documented backend endpoints: `/auth/forgot-password`, `/auth/forgot-password/verify-otp`, `/auth/resend-otp`, `/auth/reset-password`. How a code reaches the employee's phone is not the frontend's concern and is not observable from it.

---

## 12. Ambiguities found in the Swagger

Open items. Each is handled conservatively in code; none is resolved by guessing.

| # | Ambiguity | How the frontend handles it | Needed from backend |
|---|---|---|---|
| A1 | **`roles` is optional** on `User`, yet it is the only way to identify an Employee | Missing / `null` / `[]` → not an Employee | Confirm `roles` is always returned on login |
| A2 | **`expiresIn` is optional** on `AuthSession` | Typed optional; stored as `null` when absent; no logic depends on it | Confirm whether it is always sent |
| A3 | **No Employee current-user endpoint.** `/account/me` is CLIENT-only | No bootstrap request; `user` comes from `AuthSession` | Is an Employee `/me` planned? |
| A4 | **Placeholder server URL**, and base path `/api/v1` | No absolute URL hard-coded; `VITE_API_BASE_URL` with `/api/v1` fallback | Real base URLs per environment |
| A5 | **No access-token lifetime policy** beyond `expiresIn`; nothing about pre-emptive refresh | Refresh is purely **reactive** to a 401 — never scheduled | Is proactive refresh wanted? |
| A6 | `tokenType` is a free string, not an enum | Stored and echoed back; falls back to `Bearer` if empty | Confirm it is always `Bearer` |
| A7 | OTP/reset/cooldown values (300 / 600 / 60) are described as **"proposed"** | Always read from the response; never hard-coded | Confirm whether they are configurable per environment |
| A8 | `Retry-After` is documented on some 429s but not all | Treated as optional everywhere | Confirm it is sent on every 429 |
| A9 | Login has **no password minLength** (register has 8) | No client minimum on login — rejecting a valid legacy password would be worse than a round trip | Confirm this is intentional |
| A10 | `/auth/resend-otp` takes `purpose: REGISTER \| PASSWORD_RESET` | Type-pinned to `PASSWORD_RESET`; `REGISTER` is unreachable from this app | — |
| A11 | No contract statement on whether a password reset revokes existing sessions | Nothing assumed; no client-side session clearing on reset | Does reset revoke other sessions? |
| A12 | `employeeType` (`DELIVERY` / `ADMINISTRATION`, per EMPLOYEE-FLOW.md) is **not** on `User` | Not referenced; gating is on the `EMPLOYEE` role alone | Will `employeeType` be returned at login? |
| A13 | No documented behavior for logout with an already-expired access token | `skipAuthRefresh` prevents a refresh; local sign-out happens regardless of the response | Confirm the server tolerates this |
