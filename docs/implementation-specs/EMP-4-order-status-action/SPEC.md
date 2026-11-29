# EMP-4 · Order status action: implementation spec

**Status:** 🔒 Blocked — do not start
**Depends on:** EMP-3
**Blocked by:** **Q6 (hard blocker — which transitions the employee may perform)**, Q5
**Blocks:** nothing

> **This is the MVP's reason to exist, and its riskiest surface.** A wrong transition recorded in the field means an employee believes a handover is logged when it is not — or logs one that never happened. Nothing here is guessed.

---

## Goal

An employee can advance an order to its next allowed status, with a confirmation step, clear pending feedback, and no possibility of recording the action twice.

## User story

As an employee, I want to record that I have completed the handover, so that the order's status is accurate the moment the job is done.

## User flow

1. On the order details page, the employee sees the action the order's current status allows.
2. They tap it. A confirmation dialog states plainly what will change.
3. They confirm. The button enters a pending state and cannot be pressed again.
4. On success: a success message, the status updates on this page, and the orders list behind it reflects the change.
5. On failure: a clear error, the status is **not** changed on screen, and the action can be retried.
6. On a conflict (someone else moved the order), the server's outcome wins and the order is refetched.

## Scope

**In:** deriving which action is available, the confirmation dialog, the mutation hook, the pending and disabled states, cache invalidation, success feedback, conflict and failure handling, the shared `ConfirmDialog` and a toast mechanism.

**Out:** choosing an arbitrary status, bulk actions, undo, reassignment, the client-side half of the workflow, feedback.

## Acceptance criteria

- [ ] The available action comes from the order's current status **as returned by the server** — the workflow is never hard-coded from the planning images
- [ ] If the API returns the allowed action per order (preferred, Q6), the UI uses it verbatim
- [ ] No action is offered when the order is in a terminal state
- [ ] The action is always confirmed before it fires
- [ ] The confirm button is disabled while pending and shows an inline spinner
- [ ] Double-tap, Enter-spam and a second dialog cannot produce two requests
- [ ] The dialog cannot be dismissed by Escape or backdrop while the request is in flight
- [ ] On success, both `queryKeys.orders.detail(id)` and the orders list are refreshed by prefix invalidation
- [ ] On success, a success message confirms what changed
- [ ] On failure, the on-screen status is unchanged and the error is actionable
- [ ] A 409 shows the server's outcome and refetches the order; it is never auto-retried
- [ ] A 403 shows a no-access message and does not sign the employee out
- [ ] The dialog traps focus, closes on Escape when idle, and returns focus to its trigger
- [ ] Works at 390 px and is fully keyboard-operable

## Proposed frontend routes

None. This spec adds behavior to `/orders/:orderId` (EMP-3).

## API endpoints

| Capability | Method | Path |
|---|---|---|
| Advance an order's status | TBD — API contract not available yet. | TBD — API contract not available yet. |

**Preferred contract, to be requested in Q6:** the order response carries the actions the authenticated employee may perform, so the frontend renders the workflow rather than reimplementing it. If that is not possible, the exact transition table must be documented by the backend before implementation.

## Request payloads

TBD — API contract not available yet. *(Whether the request names a target status or an action is unconfirmed.)*

## Response types

TBD — API contract not available yet. *(Ideally the updated order, so the detail cache can be written directly before invalidating.)*

## Validation rules

None — the action is a button, not a form. **`features/orders` therefore has no `validation/` folder.**

## State ownership

| State | Home |
|---|---|
| The order and its current status | React Query |
| Confirmation dialog open | Local `useState` |
| Mutation pending / error | React Query mutation state — never mirrored into `useState` |

## Loading state

The pending state is on the action itself: disabled button with an inline spinner and a "working" label. The page does not show a full-page loader for a mutation.

## Empty state

Not applicable.

## Error state

| Case | Treatment |
|---|---|
| 409 conflict | "This order was changed somewhere else" + refetch. Never auto-retry. |
| 403 | No-access message; stay signed in |
| 422 / 400 | Show the server's rejection reason once the envelope is known (Q10) |
| Network / timeout | "Can't reach the server" + Retry — the most likely failure in the field |
| 5xx | "Something went wrong on our side" + Retry |

## Success feedback

A success toast naming the new status, plus the updated status visible on the page. Both — a toast alone is missed when the phone is in sunlight.

## Responsive behavior

The action sits in a reachable position on mobile — bottom of the content or a sticky footer, never hidden behind a scroll. The dialog is full-width on mobile, scrolls internally, and keeps its buttons reachable above the keyboard.

## Accessibility requirements

The dialog has an accessible name and description, traps focus, and returns focus to the trigger. The pending state is announced via `aria-live="polite"`. The action button's label says what will happen, not just "Confirm". Status change is announced, not conveyed by color alone.

## Optimistic update decision

**Explicitly NOT optimistic.**

Reasoning: the server owns the transition and can legitimately reject it — wrong current status, order reassigned, permission changed, conflicting action by the client. A false "done" in the field is far more costly than a brief spinner. Instead: write the response into the detail cache if it returns the updated order, then invalidate by prefix.

This decision is revisited only if the backend guarantees the transition cannot fail for a valid current status.

## Risks

| Risk | Mitigation |
|---|---|
| **The workflow is guessed from the planning images** | Hard block on Q6. The images split the flow across client and employee; the employee's half is unconfirmed. |
| Flaky connection → employee taps repeatedly | Disabled-while-pending, dialog dismissal blocked, no mutation retry |
| Stale status shown after the action | Prefix invalidation of `['orders']` |
| Two devices acting on one order | 409 handled as a first-class case, not a generic error |
| Terminal state still offers an action | Derive availability from the server, never from an assumption |

## Manual testing checklist

- [ ] Each status shows the correct action, or none
- [ ] Confirm dialog appears every time; cancel changes nothing
- [ ] Success → toast, status updated here and on the list
- [ ] Double-tap confirm → exactly one request (check the network panel)
- [ ] Escape/backdrop during the request → dialog stays open
- [ ] Forced 409 → correct message, order refetched
- [ ] Forced 500 → status unchanged, Retry works
- [ ] Offline mid-action → clear error, nothing falsely advanced
- [ ] 390 / 768 / 1024 / 1440 px
- [ ] Keyboard-only; focus returns to the trigger; change announced

## Expected files

| Action | Path |
|---|---|
| create | `src/features/orders/components/OrderStatusAction.tsx` |
| create | `src/features/orders/hooks/useOrderStatusMutation.ts` |
| create | `src/shared/components/ConfirmDialog.tsx` |
| create | toast/snackbar mechanism in `src/shared/components/` + its provider in `src/app/providers/` |
| modify | `src/features/orders/{api/orders.ts,types.ts}` |
| modify | `src/features/orders/pages/OrderDetailsPage.tsx` |
| modify | `src/shared/types/api.ts` |

## Out of scope

Arbitrary status selection · bulk actions · undo · reassignment · the client-side transition · feedback · notifications.

## Open questions

- **Q6 (hard blocker)** — which transitions may the employee perform? Does the employee ever set the intermediate status, or only the final one? Does the API return the allowed action per order?
- **Q5** — exact status wire values.
- **Q10** — the rejection-reason shape for a refused transition.
- Is the transition idempotent? If the employee retries after a timeout that actually succeeded, what does the API return?
