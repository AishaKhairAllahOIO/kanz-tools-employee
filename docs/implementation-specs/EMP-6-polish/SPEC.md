# EMP-6 · Polish, accessibility, tests and handover: implementation spec

**Status:** 🔒 Not started
**Depends on:** EMP-0 … EMP-5
**Blocked by:** nothing of its own — it needs the features to exist first

---

## Goal

Take the working MVP and make it genuinely usable in the field: responsive at every width, operable by keyboard and screen reader, covered by tests where a bug would be expensive, and documented well enough for someone new to run it.

## User story

As an employee using this on a phone in the field, I want the app to be fast, legible and reliable, so that I can finish a handover without fighting the interface.

## User flow

No new flow. Every existing flow is re-walked at each breakpoint, by keyboard, and under failure conditions.

## Scope

**In:** a responsive pass, an accessibility pass, reduced-motion support, a consistency pass over the four UI states, a first test suite, the README, and removal of any leftover scaffolding.

**Out:** new product features, redesign, performance work beyond obvious wins, CI configuration (unless the team asks), E2E test infrastructure.

## Acceptance criteria

### Responsive

- [ ] Every screen checked at **390 / 768 / 1024 / 1440 px**, portrait and landscape
- [ ] No unintended horizontal overflow at any width
- [ ] Touch targets ≥ 44×44 px with adequate spacing
- [ ] Long names, locations, prices and product titles wrap or truncate cleanly
- [ ] Dialogs fit the viewport, scroll internally, and keep their actions reachable above the keyboard
- [ ] Sticky and fixed elements never cover content; `100dvh` is used, not `100vh`

### Accessibility

- [ ] Headings in order; one `<h1>` per page; landmarks (`<main>`, `<nav aria-label>`) present
- [ ] Every input has a real label; every icon-only button has an `aria-label`
- [ ] Full keyboard walkthrough of login → orders → details → status action → profile
- [ ] Visible focus indicator everywhere; never removed without a replacement
- [ ] Dialogs trap focus, close on Escape when idle, and return focus to the trigger
- [ ] No nested interactive elements (no button inside a clickable card)
- [ ] Status and error meaning never carried by color alone
- [ ] Async outcomes announced with `aria-live="polite"`
- [ ] Text contrast meets WCAG AA (4.5:1)
- [ ] A skip link reaches `#main-content`, and focus moves sensibly on route change
- [ ] `prefers-reduced-motion` honoured *(the base rule exists from EMP-0 — verify it holds for every animation added since)*

### Consistency

- [ ] Every data view has all four states: loading, empty, error with retry, success feedback
- [ ] Every skeleton is shaped like its result
- [ ] Error copy says what happened and what to do next — never a raw code or stack trace
- [ ] No literal query key, hard-coded route string, or arbitrary color value anywhere
- [ ] No `any`; no leftover `console.log`; no unused export
- [ ] `FoundationPlaceholder` is gone *(deleted in EMP-1 — confirm)*

### Tests *(first tests in the project)*

- [ ] Vitest + Testing Library installed and a `test` script added
- [ ] `shared/api/errors.ts` — status, network, timeout and cancel classification; `retryable` is false for every 4xx
- [ ] `shared/lib/safeRedirect.ts` — rejects absolute URLs, `//host`, scheme-prefixed and malformed input; accepts same-origin relative paths
- [ ] `RequireAuth` / `PublicOnly` — redirect behavior in both states
- [ ] The queryClient retry predicate — never retries a 4xx
- [ ] The status-action mutation — does not change displayed status on failure
- [ ] `npm run test` passes and is documented in the README

### Documentation

- [ ] README: what the app is, prerequisites, install, `dev` / `build` / `lint` / `test`, the folder structure and layer rules, env variable **names only** — never values
- [ ] `docs/EMPLOYER-FRONTEND-ARCHITECTURE.md` updated: resolved TBDs promoted to Known, the phase marker advanced
- [ ] Each spec's acceptance criteria reviewed one by one and marked off

## Proposed frontend routes

None.

## API endpoints

None. This spec adds no API call.

## Request payloads

Not applicable.

## Response types

Not applicable.

## Validation rules

Not applicable.

## State ownership

No change. Part of this pass is confirming the §14 state-ownership rules were actually followed — in particular that no query data was copied into `useState` or Zustand.

## Loading / empty / error / success states

This spec's main job is auditing them for completeness and consistency across every view, rather than adding new ones.

## Responsive behavior

See the responsive criteria above. The target device is a phone; desktop is secondary (pending D2).

## Accessibility requirements

See the accessibility criteria above.

## Optimistic update decision

No change. Confirm that the status action is still **not** optimistic and that EMP-4's reasoning still holds.

## Risks

| Risk | Mitigation |
|---|---|
| Polish is cut when the deadline tightens | The responsive and a11y criteria are release blockers, not nice-to-haves |
| Tests arrive so late they are skipped | Keep the first suite small and high-value: parsers, guards, retry logic |
| RTL discovered at this stage (D5) | Settle D5 before EMP-0 ships; retrofitting here is expensive |
| Contrast failures in a palette chosen earlier | Check contrast when tokens are defined, not only here |

## Manual testing checklist

- [ ] Full demo flow (section 19 of the architecture doc) at 390 px on a real phone
- [ ] Same flow at 768 / 1024 / 1440 px
- [ ] Same flow keyboard-only, with no mouse
- [ ] Same flow with a screen reader on the critical path
- [ ] Throttled 3G and fully offline
- [ ] Every error path forced at least once
- [ ] A long session left idle, then an action taken (expiry handling)

## Expected files

| Action | Path |
|---|---|
| create | `vitest.config.ts`, `src/test/setup.ts` |
| create | test files beside the code they cover |
| create / modify | `README.md` |
| modify | `package.json` (`test` script, dev dependencies) |
| modify | components needing responsive or a11y fixes |
| modify | `docs/EMPLOYER-FRONTEND-ARCHITECTURE.md` |

## Out of scope

New features · redesign · E2E infrastructure · CI pipelines · analytics · error-reporting services · i18n *(unless D5 makes RTL a requirement, in which case it is its own spec, not polish)*.

## Open questions

- **D2** — must desktop be fully supported, or is mobile the only target?
- **D5** — is RTL required? If yes, it is a dedicated spec, planned before EMP-0 ships, not retrofitted here.
- Does the team want CI running build, lint and tests on every PR? *(Recommended, but outside this spec unless asked.)*
