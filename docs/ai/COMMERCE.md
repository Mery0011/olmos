# Olmos demo checkout — 2026-10-23

## Accepted scope

The user requested shopping bag, orders and payments, then explicitly chose **Visa presentation with no real payment**, with **$15 shipping**. This implementation is a demo flow, not an integration with Visa, a bank, Stripe, PayPal or Toss. Keep the existing packages and GraphQL/Apollo/Nest architecture.

- Currency: USD; server and client calculate integer minor units. Shipping is 1500 cents per order.
- Initially the screens identified the demo explicitly. The user subsequently requested realistic prototype copy and removal of visible demo labels; see the follow-up below. There are no PAN, expiry or CVV inputs, payment credentials or gateway calls.
- Saved orders use `isDemo=true`, `status=DEMO_CONFIRMED`, `paymentMethod=DEMO_VISA`. They must never be presented as paid or fulfilled orders. Demo purchases do not change product status, stock, catalog counters or member points.

## Frontend

- `libs/cart.ts`: SSR-safe external store shared by the header and product/cart/checkout pages. Persists only product IDs and quantities under `olmos.cart.v1`; validates stored input, deduplicates IDs and bounds the bag to 50 distinct products / 10 units each. Supports remove, quantity changes and cross-tab storage updates.
- Header bag link on desktop/mobile; Add to bag and View bag on product detail. Scoped cart-page styles and a max-359px adjustment for the extra mobile header icon; existing desktop styles otherwise retained.
- `/cart`: fresh current catalog values, unavailable-item handling, quantity controls and $15 shipping summary. Links to `/checkout` and `/orders`.
- `/checkout`: authenticated demo Visa confirmation with delivery form. Login returns to checkout. Locks concurrent submissions; failed confirmations retain the bag. A payload digest and random retry ID in session storage allow retries without storing addresses/card information there. After success, clears the retry marker and subtracts only the confirmed quantities, preserving other bag changes.
- `/orders`, `/orders?id=<id>`: owner history (latest 50) / detail, immutable order snapshots, delivery summary and demo status. Private order queries bypass Apollo cache and reset their component when the account changes.
- New labels supplied in English, Korean, Russian and Uzbek.

## API and persistence

- `getCartProducts(input: CartProductsInput!)`: bounded public catalog read for bag IDs, hides deleted products, reports active/sold availability without recording views.
- `createDemoOrder(input: CreateDemoOrderInput!)`, `getMyOrders`, `getMyOrder(orderId: String!)`: authenticated resolver class; service independently checks that the member still exists and is ACTIVE. Owner predicates are included on every order read.
- Order DTOs/schemas live in the existing libs/schemas conventions; `OrderModule` is imported only in API ComponentsModule. No batch work added.
- Server reloads ACTIVE catalog products, snapshots title/image/unit price, computes subtotal + shipping and rejects a stale displayed subtotal. Client price/status/shipping-charge/payment fields are not accepted at all. Nested input validation rejects unknown fields, invalid phones, missing addresses, duplicate IDs and invalid quantities.
- New `orders` collection with unique `(memberId, requestId)` and `orderNumber` indexes plus owner/date history index. No alteration/backfill of existing collections. Model initialization verifies indexes before creating an order. Existing successful requests return their original snapshot even if catalog prices change later; concurrent duplicate inserts recover through the unique index. Reusing a retry key with a different payload is rejected.

## Validation and limitations

- Backend: 122 tests across 13 suites passed, including demo totals, forged payment fields/amounts, validation failures, unavailable products, active-member authorization, owner-scoped reads, repeated/racing requests, demo-only schema restrictions and bounded cart catalog reads.
- Code-first GraphQL schema generation and validation of the actual sibling frontend operations passed without MongoDB. Backend-only CI uses the committed operation fixture when the frontend checkout is absent.
- Frontend: 72 tests passed, including actual checkout submission, duplicate-submit lock, network-failure retry identity, no card fields in the mutation, login requirement, cart persistence/cross-tab/removal behavior and mobile navigation integration.
- Frontend and API/batch typechecks passed. Frontend lint passed with native-image warnings. Frontend standalone production build and both Nest builds passed in temporary source copies without `.env`; active local output was not replaced.
- Local listening was denied by session policy (`listen EPERM` on 127.0.0.1). No interactive desktop/mobile browser visual verification or real MongoDB checkout test is claimed. Temporary UI fixture attempted no database connection. Browser/device review is still required before promotion.
- No packages, credentials, server services or live data changed; no commit, push or deployment performed. The live site still runs the preceding release. Deploy the API contract before the frontend, using the existing checked-artifact promotion process; first-install helpers are not upgrade scripts.

## Future real commerce

Real payment would be separate authorized work: select an eligible merchant provider, hosted payment collection and signed provider verification; add proper inventory/reservation, shipping/tax/cancellation/refund and operational policies before accepting actual money. The present demo confirmation is not payment verification.

## 2026-11-12 — Account-scoped browser bags

- Supersedes the original shared `olmos.cart.v1` behavior above. Bags now use `olmos.cart.v2:member:<memberId>` or a separate `olmos.cart.v2:guest` entry. Logout/account changes switch the visible bag instead of exposing the previous member's items; returning to the account restores its own saved quantities.
- The store subscribes to Apollo member/loading changes, hides guest data during initial identity restoration and checks the active identity before mutations. Current-owner storage events still update other mounted bag consumers. Storage-denied/quota failures retain separate in-memory bags per owner for the current page lifetime.
- Existing v1 bags are not imported because their owner cannot be determined safely. Guest bags are not automatically merged into an account. Storage remains browser-local, not a server cart or cross-device feature.
- API order ownership and checkout contracts remain unchanged. Typecheck, all 78 frontend tests and lint passed (existing native-image warnings). No production deployment or database change was performed.

## 2026-10-23 — Requested prototype confirmation copy

- User explicitly requested simulating a completed payment and same-day dispatch message. Removed visible demo-only banners/card labels in the local cart, checkout and order screens. Payment button reads “Pay now”; after successful order creation the confirmation reads “Payment confirmed” and “Your order will be sent today.” The confirmation is not displayed before saving or on a failed request. Added corresponding en/kr/ru/uz labels.
- This changes prototype presentation only. The API remains `createDemoOrder`, records remain DEMO_CONFIRMED / DEMO_VISA / isDemo=true, and no payment capture, inventory change or dispatch integration exists. These visible messages do not establish actual payment or shipment. No production promotion was performed.

## 2026-11-12 — Cross-tab session protection

- App-level storage/focus/pageshow/visibility listeners detect a token belonging to another member, or logout in another tab. The stale member is cleared immediately and the affected tab reloads to reset private UI/cache/connection state. Token changes that still match the current member do not force a reload.
- Checkout requires a valid unexpired token matching the displayed member, binds that exact token/member in operation context, rechecks after retry-ID generation and lets Apollo reject mismatched context before any network forwarding. This guard does not rely on the storage event arriving first.
- Disposed or changed-session checkout work cannot submit after preparation, display a late confirmation or clear another member's bag. No changes to server order ownership, payment simulation or database contracts.
- All 90 frontend tests, typecheck and lint passed (existing native-image warnings). Validation used isolated mocked transport/storage and DOM components, not production transactions or new visual device checks. Local changes only; deployment remains separate.
