# EMP-3 · Order details: implementation spec

**Status:** 🔒 Blocked — do not start
**Depends on:** EMP-2
**Blocked by:** Q5 (status values), Q9 (location format), Q11 (money), Q12 (ordered-product fields)
**Blocks:** EMP-4

---

## Goal

An employee can open one order and see everything needed to carry out the handover: what is being delivered or collected, where, and what the money on the job is.

## User story

As an employee, I want to open an order and see its products, location and charges, so that I can complete the handover correctly while standing in front of the client.

## User flow

1. From the orders list, the employee taps a card.
2. A skeleton shows while the order loads.
3. The details render: ordered products, price, insurance, extra price, current status, location.
4. If the order does not exist, a not-found state offers a way back to the list.
5. If the order is not theirs, a no-access state shows — **without signing them out**.
6. The status action lives here, but is implemented in EMP-4.

## Scope

**In:** the `/orders/:orderId` route, the details page, the ordered-products list, the price summary, the status display, the location display as text, and the 403 / 404 / error states.

**Out:** the status mutation (EMP-4), map rendering (EMP-8), feedback (EMP-7), editing anything on the order.

## Acceptance criteria

- [ ] `/orders/:orderId` requires a session
- [ ] The order id comes from the route param — never from component state
- [ ] Loading shows a skeleton shaped like the real layout
- [ ] Ordered products render with the fields the API actually returns (Q12), and nothing invented
- [ ] Price, insurance and extra price are each labelled and formatted by the single money helper
- [ ] The current status is shown with a labelled chip; color is never the only indicator
- [ ] Location renders as text; a missing location degrades gracefully
- [ ] 404 → not-found state with a link back to `/orders`
- [ ] 403 → no-access state; the employee stays signed in
- [ ] Network/5xx → error state with Retry
- [ ] A long product list scrolls without breaking the page; no horizontal overflow at 390 px
- [ ] Back navigation returns to the list with its cached data intact

## Proposed frontend routes

*Frontend routes only — not backend endpoints.*

| Path | Guard | Page |
|---|---|---|
| `/orders/:orderId` | protected | `OrderDetailsPage` (lazy) |

## API endpoints

| Capability | Method | Path |
|---|---|---|
| Fetch one order's details | TBD — API contract not available yet. | TBD — API contract not available yet. |

## Request payloads

None expected beyond the order identifier in the path. TBD — API contract not available yet.

## Response types

TBD — API contract not available yet.

Fields named in the planning images, unconfirmed: ordered products, price, insurance, extra price, status, location. Whether client details are returned — and which of them an employee is allowed to see — is an open privacy question.

## Validation rules

None — this spec has no form.

## State ownership

| State | Home |
|---|---|
| Order details | React Query, `queryKeys.orders.detail(orderId)` |
| `orderId` | Route param |
| Any expand/collapse on the product list | Local `useState` |

## Loading state

A skeleton matching the real layout: a header block, a product-row list, and a price-summary block. Not a centered spinner.

## Empty state

Not applicable at page level. If an order somehow has no products, show a short inline "No products on this order" rather than an empty region.

## Error state

| Case | Treatment |
|---|---|
| 404 | Page-level not-found with a link to `/orders` |
| 403 | "You don't have access to this order" — no sign-out |
| 401 | Global expired-session flow (EMP-1) |
| Network / timeout / 5xx | `ErrorState` with Retry |

## Success feedback

None — this spec has no mutation.

## Responsive behavior

Single column on mobile, with the price summary directly above the status action area so the primary task is reachable without scrolling back. On ≥ 1024 px, products and summary may sit side by side. Product names wrap; the layout never overflows horizontally.

## Accessibility requirements

One `<h1>` naming the order. The product list is a real list. The price summary uses a definition list or a table with proper headers, so a screen reader pairs each label with its amount. The status chip is labelled in text.

## Optimistic update decision

**None.** This spec is read-only.

## Risks

| Risk | Mitigation |
|---|---|
| Ordered-product fields are guessed | Hard block on Q12 |
| Money rendered inconsistently with the list | One shared `formatMoney` helper, introduced in EMP-2 |
| Location format unknown | Block on Q9; render text in this spec, defer the map to EMP-8 |
| Client personal data over-exposed | Confirm which client fields an employee may see before rendering any |
| Deep link to a stale or reassigned order | 404 and 403 states are first-class, not afterthoughts |

## Manual testing checklist

- [ ] Open from the list; open by deep link with a cold cache
- [ ] Unknown id → 404 state; another employee's order → 403, still signed in
- [ ] Order with many products; order with one product
- [ ] Missing optional fields degrade gracefully
- [ ] Offline → error state; Retry recovers
- [ ] Back to the list → no refetch flash
- [ ] 390 / 768 / 1024 / 1440 px
- [ ] Screen reader reads each charge with its label

## Expected files

| Action | Path |
|---|---|
| create | `src/features/orders/pages/OrderDetailsPage.tsx` |
| create | `src/features/orders/components/{OrderProductList,OrderPriceSummary,OrderDetailsSkeleton,OrderLocation}.tsx` |
| create | `src/features/orders/hooks/useOrder.ts` |
| modify | `src/features/orders/{api/orders.ts,routes.ts,types.ts}` |
| modify | `src/shared/api/queryKeys.ts`, `src/shared/types/api.ts` |

## Out of scope

Status transitions · maps · feedback · editing the order · contacting the client · any Dashboard or Client view.

## Open questions

- **Q5** — exact status wire values.
- **Q9** — is location a text address, coordinates, or both?
- **Q11** — money currency and numeric type.
- **Q12** — exactly which ordered-product fields are returned.
- Which client fields, if any, is an employee permitted to see?
