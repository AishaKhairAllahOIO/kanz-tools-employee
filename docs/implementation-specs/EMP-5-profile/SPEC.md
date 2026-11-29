# EMP-5 · Employee profile: implementation spec

**Status:** 🔒 Blocked — do not start
**Depends on:** EMP-1
**Blocked by:** Q4 (profile fields and image support), Q10 (error envelope)
**Blocks:** nothing

> Independent of the orders chain. Once EMP-1 lands, this can run in parallel with EMP-2…EMP-4 — the two tracks share no files.

---

## Goal

An employee can see their own profile and correct their name and phone number.

## User story

As an employee, I want to check and update my contact details, so that the office and clients can reach me on the right number.

## User flow

1. The employee opens Profile from the app navigation.
2. The profile loads and shows their details.
3. They tap Edit; the name and phone fields become editable in place.
4. They change a value and save. The button shows a pending state.
5. On success, the view returns to read mode and a success message confirms the save.
6. On failure, the form stays open with their input intact and the error shown.
7. Cancelling with unsaved changes asks before discarding.

## Scope

**In:** the `/profile` route, the profile view, inline edit of name and phone, the Zod schema, the fetch and update hooks, server-error mapping onto fields, and all four UI states. Profile image upload **only if Q4 confirms the API supports it**.

**Out:** password change, email change, notification settings, availability or shift settings, any view of another employee's profile, employee management.

## Acceptance criteria

- [ ] `/profile` requires a session
- [ ] Loading shows a skeleton shaped like the profile layout
- [ ] Only fields the API actually returns are rendered — `image`, `location` and `age` appear **only** if Q4 confirms them
- [ ] Edit mode is seeded from the query data via `defaultValues` / `reset`, never by copying it into `useState`
- [ ] Name and phone validate client-side against the server's confirmed rules only
- [ ] Submit is disabled while pending; duplicate submission is impossible
- [ ] Server validation errors land on the matching field; unmapped errors go to a form-level banner
- [ ] On success, the profile cache is updated and a success message shows
- [ ] Cancelling a dirty form asks for confirmation before discarding
- [ ] Load failure → error state with Retry
- [ ] Works at 390 px; fully keyboard-operable; every input has a real label

## Proposed frontend routes

*Frontend routes only — not backend endpoints.*

| Path | Guard | Page |
|---|---|---|
| `/profile` | protected | `ProfilePage` (lazy) |

**Decision:** inline edit on `/profile`, not a separate `/profile/edit` route and not a dialog. Two fields do not justify a navigation step on a phone.

## API endpoints

| Capability | Method | Path |
|---|---|---|
| Fetch the authenticated employee's profile | TBD — API contract not available yet. | TBD — API contract not available yet. |
| Update name and phone | TBD — API contract not available yet. | TBD — API contract not available yet. |
| Upload profile image *(only if supported)* | TBD — API contract not available yet. | TBD — API contract not available yet. |

## Request payloads

TBD — API contract not available yet. *(Which fields are editable, and whether the update is a full or partial write, is Q4.)*

## Response types

TBD — API contract not available yet.

Fields named in the planning images, unconfirmed: name, phone, image, location, age. **Do not render a field the API does not return, and do not invent one.**

## Validation rules

| Field | Rule | Message |
|---|---|---|
| Name | TBD — API contract not available yet. Expect: trimmed, required, a maximum length | Written once the rule is confirmed |
| Phone | TBD — API contract not available yet. **Do not invent a phone format or country rule** | Written once the rule is confirmed |

Client validation is for feedback. The server stays authoritative.

## State ownership

| State | Home |
|---|---|
| Profile data | React Query, `queryKeys.profile` |
| Edit mode on/off | Local `useState` |
| Form values, dirty flag, errors | React Hook Form |
| Discard-confirmation dialog | Local `useState` |

## Loading state

A skeleton matching the profile layout. In edit mode, the submit button shows an inline spinner while pending.

## Empty state

Not applicable — an authenticated employee always has a profile. If the request succeeds but returns nothing, treat it as an error, not an empty state.

## Error state

| Case | Treatment |
|---|---|
| Load failure (network / 5xx) | `ErrorState` with Retry |
| 400 validation | `setError` per field; unmapped details to a form banner |
| 409 (e.g. phone already in use) | Shown on the relevant field |
| 401 | Global expired-session flow |
| Image too large / wrong type | Inline message on the upload control, before any request |

## Success feedback

A success toast ("Profile updated") plus an immediate return to read mode showing the new values.

## Responsive behavior

Single column, comfortable tap targets (`min-h-11`), full-width inputs on mobile. Long names and emails wrap rather than overflow. The layout does not jump when the keyboard opens.

## Accessibility requirements

Every input has a visible `<label>`; `autoComplete="name"` / `"tel"`; errors linked via `aria-describedby`; the discard dialog traps focus and returns it to the trigger; edit and read modes both keep a logical heading order; the image control, if built, has a text label and is keyboard-operable.

## Optimistic update decision

**Not optimistic.** The server may normalize a phone number or reject a value, and the correct result must be what is displayed. Update the cache from the response, then invalidate.

## Risks

| Risk | Mitigation |
|---|---|
| Fields rendered that the API does not return | Hard block on Q4; render conditionally |
| A phone format invented client-side | Mirror only the server's confirmed rule |
| Image upload built against a guessed endpoint | Defer entirely unless Q4 confirms it |
| Unsaved edits lost | Dirty check plus a discard confirmation |
| Form state mirroring query data | Seed with `reset`, never with `useState` |

## Manual testing checklist

- [ ] Load → skeleton → profile
- [ ] Edit, change the name, save → success, values persist after reload
- [ ] Submit invalid input → inline field errors
- [ ] Forced server validation error → lands on the right field
- [ ] Double-click save → one request
- [ ] Edit, change a value, cancel → discard confirmation
- [ ] Offline save → clear error; input is not lost
- [ ] Optional fields absent → nothing broken, no empty labels
- [ ] 390 / 768 / 1024 / 1440 px; keyboard-only; labels read correctly

## Expected files

| Action | Path |
|---|---|
| create | `src/features/profile/pages/ProfilePage.tsx` |
| create | `src/features/profile/components/{ProfileView,ProfileEditForm}.tsx` |
| create | `src/features/profile/api/profile.ts` |
| create | `src/features/profile/hooks/{useProfile,useUpdateProfile}.ts` |
| create | `src/features/profile/validation/profileSchema.ts` |
| modify | `src/features/profile/{routes.ts,index.ts}` |
| modify | `src/shared/api/queryKeys.ts`, `src/shared/types/api.ts` |
| modify | `src/app/router/router.tsx` |

## Out of scope

Password change · email change · notification settings · availability or shifts · viewing another employee · employee management (Dashboard) · account deletion.

## Open questions

- **Q4** — exact returned fields; are `image`, `location`, `age` supported? Which are editable? Is image upload supported, with what endpoint, content type and size limit?
- **Q10** — the 400 validation-detail shape, needed to map errors onto fields.
- Is the phone number also the login identifier? If so, changing it may end the session — the backend must say what happens.
