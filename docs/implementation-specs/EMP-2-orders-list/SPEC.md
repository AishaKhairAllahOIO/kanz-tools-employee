# EMP-2 · Orders list: implementation spec

**Status:** 🔒 Blocked — do not start
**Depends on:** EMP-1
**Blocked by:** Q5 (status values), Q8 (list shape, scoping, paging), Q11 (money fields)
**Blocks:** EMP-3

---

## Goal

A signed-in employee can see the orders assigned to them, with enough information on each card to decide which one to open.

## User story

As an employee, I want to see my assigned orders at a glance, so that I know what work is waiting and what state each job is in.

## User flow

1. The employee signs in and lands on the orders list.
2. Skeleton cards show while the list loads.
3. The list renders one card per order: price, location, client name *(if returned)*, status.
4. With no assigned orders, an empty state explains that and does not look broken.
5. If the request fails, an error state with Retry appears.
6. Tapping a card opens that order's details (EMP-3).

## Scope

**In:** the `/orders` route, the orders list page, the order card, the status chip, all four UI states, the list query hook and its API function, the app shell navigation between Orders and Profile.

**Out:** order details, any status mutation, filtering, search, sorting, pagination, maps, feedback.

## Acceptance criteria

- [ ] `/orders` requires a session; a guest is redirected to login
- [ ] Loading shows skeleton cards shaped like real cards — not a bare spinner
- [ ] Each card shows price, location and status; client name shows only when the API returns it
- [ ] The status chip pairs color with a **text label** — color is never the only indicator
- [ ] No assigned orders → empty state with a clear explanation
- [ ] Request failure → error state with a working Retry
- [ ] A 4xx is never auto-retried
- [ ] Tapping a card navigates to that order's details route
- [ ] Long client names, locations and prices wrap or truncate without breaking the card
- [ ] The whole list is keyboard-navigable; each card is a single interactive element with no nested buttons
- [ ] Works at 390 px with no horizontal overflow
- [ ] Money is formatted in exactly one place, per Q11

## Proposed frontend routes

*Frontend routes only — not backend endpoints.*

| Path | Guard | Page |
|---|---|---|
| `/orders` | protected | `OrdersPage` (lazy) |

## API endpoints

| Capability | Method | Path |
|---|---|---|
| List the orders assigned to the authenticated employee | TBD — API contract not available yet. | TBD — API contract not available yet. |

**Requirement to confirm:** the list must be scoped to the authenticated employee **server-side**. The frontend must never receive other employees' orders and filter them out — that is an authorization boundary, not a UI concern.

## Request payloads

TBD — API contract not available yet. *(Whether query parameters exist for status, paging or sorting is Q8.)*

## Response types

TBD — API contract not available yet.

Shape expected from the planning images, unconfirmed: a collection of order summaries carrying an id, price, location, status and possibly a client name.

## Validation rules

None — this spec has no form.

## State ownership

| State | Home |
|---|---|
| The orders list | React Query, `queryKeys.orders.list(filters)` |
| Selected order | The URL (the route param on the details route), never state |
| Future filter / page | The URL (`?status=`, `?page=`) — added in EMP-9 |
| Mobile nav drawer open | Local `useState` |

Never copy the list into `useState`.

## Loading state

A fixed number of skeleton cards matching the real card's height and internal layout, so the page does not jump when data arrives.

## Empty state

`EmptyState`: "No orders assigned to you yet." plus a short line explaining that orders appear here once an administrator assigns them. No call-to-action — the employee cannot create an order.

## Error state

`ErrorState` with normalized copy from `shared/api/errors.ts` and a Retry wired to `refetch`. Retry is offered on 5xx, network and timeout errors only. A 403 shows a no-access message and does **not** sign the user out.

## Success feedback

None — this spec has no mutation.

## Responsive behavior

| Width | Layout |
|---|---|
| < 768 px (primary) | Single column of full-width cards; bottom navigation |
| ≥ 768 px | Constrained column or a two-column grid; sidebar navigation |

Touch targets ≥ 44 px. Long text wraps or ellipsizes.

## Accessibility requirements

The list is a `<ul>`/`<li>` structure. Each card is one link — **no nested interactive elements**. The status chip's meaning is in its text, not only its color. A visible focus ring on every card. One `<h1>` on the page.

## Optimistic update decision

**None.** This spec is read-only.

## Risks

| Risk | Mitigation |
|---|---|
| Status values are guessed | Hard block on Q5; mirror the API's literal values, never "fix" their spelling |
| Money type and currency unknown | Block on Q11; one formatting helper, never ad-hoc `toFixed` |
| List not scoped server-side | Confirm in Q8; never filter client-side as a substitute |
| Unbounded list on a phone | Confirm paging in Q8 before shipping to an employee with many orders |
| Client name may be absent | Render conditionally; never show an empty label |

## Manual testing checklist

- [ ] Loading skeletons (throttle the network)
- [ ] Populated list; each card's fields correct
- [ ] Account with no orders → empty state
- [ ] Offline → error state; Retry recovers
- [ ] Forced 500 → Retry offered; forced 404/403 → correct state, no sign-out
- [ ] Very long client name and location
- [ ] Each status value renders a distinct, labelled chip
- [ ] 390 / 768 / 1024 / 1440 px
- [ ] Keyboard-only navigation to a card and through to details

## Expected files

| Action | Path |
|---|---|
| create | `src/features/orders/pages/OrdersPage.tsx` |
| create | `src/features/orders/components/{OrderList,OrderCard,OrderStatusChip,OrderListSkeleton}.tsx` |
| create | `src/features/orders/api/orders.ts` |
| create | `src/features/orders/hooks/useOrders.ts` |
| create | `src/features/orders/types.ts` |
| create | `src/shared/layout/AppShell.tsx` *(slot-based; receives nav items from `app`)* |
| create | `src/shared/lib/formatMoney.ts` *(per Q11)* |
| modify | `src/features/orders/{routes.ts,index.ts}` |
| modify | `src/shared/api/queryKeys.ts`, `src/shared/types/api.ts` |
| modify | `src/app/router/router.tsx` |

## Out of scope

Order details · status mutations · filtering · search · sorting · pagination · maps · feedback · any Dashboard or Client view of orders.

## Open questions

- **Q5** — the exact wire values for order status.
- **Q8** — is the list paginated, filterable, sortable? Parameter names? Is it scoped server-side?
- **Q11** — currency and numeric type for money fields; who formats.
- Is `clientName` present on the list response, or only on the details response?
