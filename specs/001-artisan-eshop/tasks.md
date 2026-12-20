---
description: "Build tasks for the key4chain artisan e-shop"
---

# Tasks: key4chain Artisan E-Shop

**Input**: `specs/001-artisan-eshop/` (plan.md, spec.md, research.md, data-model.md,
contracts/, quickstart.md). Read `.specify/memory/constitution.md` before starting.

**Tests**: Lean, per Constitution III: money, stock, webhooks and access, plus one browser
test of guest checkout. Test tasks come before the code they cover within a story.

**Interface text**: keep it in a `messages.ts` per feature or route folder, never inline, so
other languages can be added later (FR-025).

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: can run in parallel (different files, no unfinished dependency)
- **[US1]-[US4]**: the user story in spec.md

---

## Phase 1: Setup

- [X] T001 Run `git init`; create a Next.js App Router project (TypeScript strict, Tailwind, ESLint, `src/` directory, npm) in the repository root without removing `.specify/`, `.claude/` or `specs/`; ensure `.gitignore` covers `.env*.local`
- [X] T002 Install drizzle-orm, drizzle-kit, @neondatabase/serverless, better-auth, stripe, resend, @aws-sdk/client-s3, @aws-sdk/s3-request-presigner, zod, vitest and @playwright/test, checking current docs for each; add scripts `typecheck`, `test`, `test:e2e`, `db:generate`, `db:migrate`, `db:seed` in `package.json`
- [ ] T003 [P] Configure Prettier and lint rules (max nesting 4, no console in `src/`) in `eslint.config.mjs` and `.prettierrc`
- [X] T004 [P] Validate environment with Zod in `src/lib/env.ts` and list every variable in `.env.example`: DATABASE_URL, TEST_DATABASE_URL, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, RESEND_API_KEY, EMAIL_FROM, BETTER_AUTH_SECRET, ORDER_LINK_SECRET, APP_URL, SHIPPING_FEE_CENTS, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, NEXT_PUBLIC_IMAGE_BASE_URL, CLOUDFLARE_ZONE_ID, CLOUDFLARE_API_TOKEN
- [X] T005 [P] Configure Vitest in `vitest.config.ts` and Playwright (phone viewport) in `playwright.config.ts`

---

## Phase 2: Foundational (blocks all stories)

- [X] T006 Define `artisans` in `src/db/schema/artisans.ts`: slug (unique), name, town, craft, story, quote, photo_key, photo_alt, certified_talavera (boolean), certification_reference, consent_given_at, consent_note, consent_withdrawn_at, timestamps
- [X] T007 Define `products` and `product_images` in `src/db/schema/products.ts`: slug (unique), name, "category (keychain, earring, talavera)", description, "price_cents (> 0, VAT included)", "stock (>= 0)" as database checks, size, materials, care, "label: certified_talavera, talavera_inspired or hand_painted_ceramic", glaze_safety, food_safe_proof (optional), safety_info, manufacturer, eu_responsible, "status: draft, published or archived", artisan_id (required); images with key (R2 base name), "alt_text (required)", position
- [X] T008 Define `orders`, `order_items`, `withdrawals` in `src/db/schema/orders.ts`: number (unique, readable), user_id (optional), email, shipping_address (EU country only), subtotal_cents, shipping_cents, vat_cents, total_cents, stripe_session_id (unique), stripe_payment_id, invoice_url, status (pending, paid, shipped, expired, withdrawal_requested, refunded), tracking_reference, paid_at, shipped_at, delivered_at, confirmation_sent_at; items with product_id, "quantity (>= 1)", unit_price_cents, product_name and artisan_name snapshots; withdrawals with order_id, items, reason (optional), requested_at, acknowledged_at, returned_at, refunded_at, refund_cents, stripe_refund_id
- [X] T009 Create the pooled WebSocket Drizzle client in `src/db/client.ts`, `drizzle.config.ts`, and the first migration in `src/db/migrations/`
- [X] T010 [P] Add money helpers (integer euro cents, `en` EUR formatting) in `src/lib/money.ts` and the EU-27 country code list in `src/lib/eu.ts`; add the R2 client (presign, head, put, delete, cache purge) in `src/lib/r2.ts` and a Next.js custom image loader for `<key>-<width>.jpg` (widths 480, 960, 1600) in `src/lib/image-loader.ts`, set in `next.config.ts` so Vercel image optimization is not used
- [X] T011 Add publish rules in `src/features/catalog/publish-rules.ts`: "Publishing requires a publishable artisan, a photo, materials and safety information"; an artisan is publishable "only with consent given and not withdrawn"; "certified_talavera requires a certified artisan"; "Earrings and ceramics require glaze_safety"; test each rule in `tests/unit/publish-rules.test.ts`
- [ ] T012 Seed 3 sample artisans and 8 sample products, names and stories clearly marked SAMPLE, in `src/db/seed.ts`, uploading placeholder images to the development R2 bucket (none committed to `public/`); the script must refuse to run when `VERCEL_ENV=production`
- [X] T013 Using the `design-taste-frontend` and `ui-ux-pro-max` skills, define design tokens (cobalt blue, warm white, terracotta; WCAG 2.2 AA contrast; reduced motion) in `src/app/globals.css`, and Button, Field, Card and EmptyState in `src/components/`; tap targets at least 44x44px; Field shows its error next to the input and keeps the typed value
- [X] T014 Build the store layout, header, footer, `error.tsx`, `loading.tsx` and `not-found.tsx` in `src/app/(store)/`, each state offering a next step

**Checkpoint**: seeded database and app shell run locally.

---

## Phase 3: User Story 1 - Buy without an account (P1) 🎯 MVP

**Goal**: browse, add to cart, pay as a guest, receive confirmation.

**Independent Test**: quickstart.md scenarios 1-5 on a phone viewport.

### Tests

- [X] T015 [P] [US1] Test stock holds in `tests/integration/stock-hold.test.ts`: two concurrent buyers of the last piece, only one succeeds; failed session creation restores stock; a changed price returns `price_changed` without holding stock; a shopper's own earlier hold is released before a retry, restoring stock once
- [X] T016 [P] [US1] Test the webhook in `tests/integration/stripe-webhook.test.ts`: bad signature 400; repeated completed event gives one order and one email; expired restores stock once; email failure returns 500; a retry after an email failure sends the email

### Implementation

- [X] T017 [P] [US1] Add published-product queries (category, artisan, `q`, sort by price or newness) in `src/features/catalog/queries.ts`
- [X] T018 [US1] Build `src/app/(store)/shop/page.tsx` with filters in the URL; cards show photo, name, price, availability and artisan
- [X] T019 [US1] Build `src/app/(store)/products/[slug]/page.tsx`: several photos, price, size, materials, care, availability, maker name, "handmade pieces vary" note, certification label, glaze and lead statement, safety information, manufacturer, EU responsible business
- [X] T020 [US1] Build the browser-stored cart in `src/features/cart/store.ts` and `src/app/(store)/cart/page.tsx`: add, change, remove; prices and stock re-read on the server via `src/features/cart/actions.ts`; show flat shipping and VAT-inclusive total before payment; tell the shopper about changes
- [X] T021 [US1] Implement `startCheckout` per `contracts/server.md` in `src/features/checkout/start-checkout.ts`: conditional stock decrement in one transaction, pending order with item snapshots, Stripe session (card only, EUR, `allowed_countries` EU-27, flat shipping, automatic tax with inclusive prices, invoice creation, expiry just over 30 minutes); release the hold on failure; errors `sold_out`, `price_changed`, `unavailable`. Keep the pending order id in a signed, strictly necessary cookie and add `releaseOwnHold()` in `src/features/checkout/release-hold.ts`: if that order is still pending, expire its open Stripe session, then move it to expired and restore stock once; if the session cannot be expired because it is complete, change nothing. Call it at the start of `startCheckout` and from `src/features/cart/actions.ts` when the cart is re-read, and set `cancel_url` to `/cart`
- [X] T022 [US1] Handle `checkout.session.completed` (paid: pending to paid, save address, totals, payment id, invoice link) and `checkout.session.expired` (pending to expired, restore stock once) in `src/app/api/stripe/webhook/route.ts` and `src/features/checkout/webhook.ts`. Send the confirmation whenever `confirmation_sent_at` is empty, including on a retry of an already paid order; refresh the cached product and shop pages when stock changes
- [X] T023 [US1] Add HMAC order tokens in `src/features/orders/token.ts` and the status and invoice page `src/app/(store)/orders/[id]/page.tsx`; invalid tokens render not-found; cover in `tests/unit/order-token.test.ts`
- [X] T024 [US1] Send the confirmation email once, setting confirmation_sent_at, in `src/features/orders/emails.ts`, with the token link from T023
- [X] T025 [US1] Build `src/app/(store)/checkout/success/page.tsx`: order number by `session_id`, a waiting state until the webhook arrives, clear the cart only once paid
- [ ] T026 [US1] Write the guest purchase browser test (Stripe test card) in `tests/e2e/guest-checkout.spec.ts`

**Checkpoint**: a guest can buy. Demo-ready, not yet legally launchable (see Phase 7).

---

## Phase 4: User Story 2 - Meet the maker (P2)

**Goal**: the person behind each piece is visible and reachable.

**Independent Test**: from any product, open the maker's profile in one tap and see their pieces.

- [X] T027 [P] [US2] Add publishable-artisan queries in `src/features/artisans/queries.ts`
- [X] T028 [US2] Build `src/app/(store)/artisans/page.tsx` and `artisans/[slug]/page.tsx`: photo, name, town, craft, story, quote, their products
- [X] T029 [US2] Add the maker block (photo, name, town, short story, profile link) in `src/features/artisans/maker-card.tsx` and use it in `products/[slug]/page.tsx`
- [ ] T030 [P] [US2] Write `src/app/(store)/talavera/page.tsx`: history, making process, certified versus inspired, in original text; verify claims (NOM-132-SCFI-1998, UNESCO 2019) against official sources and copy nothing from reference sites
- [ ] T031 [P] [US2] Write `src/app/(store)/community/page.tsx`: how artisans are paid and supported, using only owner-confirmed facts; no impact figures without store records
- [X] T032 [US2] Build the home page `src/app/(store)/page.tsx`: featured pieces and makers, how buying helps

**Checkpoint**: US1 and US2 work independently.

---

## Phase 5: User Story 4 - Run the store (P4, built before US3)

**Goal**: staff manage products, artisans, stock and shipping without technical help.

**Independent Test**: publish a new product with its artisan, then ship an order.

- [X] T033 [US4] Set up Better Auth (email and password, verification, reset, database rate limiting, `role` customer or admin) in `src/lib/auth.ts`, `src/app/api/auth/[...all]/route.ts`, `src/db/schema/auth.ts` and a migration
- [X] T034 [US4] Add the `sign-in` and `sign-up` pages in `src/app/(account)/`, sign-out, the verification email in `src/features/accounts/emails.ts`, and `scripts/make-admin.ts` to grant the admin role
- [X] T035 [US4] Test in `tests/integration/admin-access.test.ts` that visitors and customers cannot run any admin operation (including image upload) or see `/admin`, and that an image over 2 MB or not `image/jpeg` is rejected and deleted
- [X] T036 [US4] Add `requireAdmin()` in `src/features/admin/guard.ts`, used by `src/app/admin/layout.tsx` and inside every admin action; others get not-found. Every admin action that changes catalog, artisan or order data must refresh the affected cached pages
- [X] T037 [US4] Implement `saveArtisan` and `withdrawConsent` (delete photo from R2 and purge its URL, remove story and quote; unpublish products; keep order snapshots) in `src/features/admin/artisan-actions.ts` with pages in `src/app/admin/artisans/`; consent date and note are required before publishing; test first in `tests/integration/withdraw-consent.test.ts`: products unpublished, photo deleted, story and quote removed, order snapshots kept; after withdrawal, refresh every page that showed the artisan
- [X] T038 [US4] Implement `saveProduct` (stock changes by a +/- adjustment in one conditional update, never by setting a total), `publishProduct` (using publish-rules), `archiveProduct` in `src/features/admin/product-actions.ts`, and `requestImageUpload`, `confirmImageUpload` and `deleteImage` per contracts/server.md in `src/features/admin/image-actions.ts`; pages in `src/app/admin/products/`, with an uploader also used for artisan photos that accepts JPEG, PNG or WebP, resizes in the browser to 480, 960 and 1600 px JPEG, PUTs straight to R2 and requires alt text
- [X] T039 [US4] Build order list and detail in `src/app/admin/orders/` with `markShipped(orderId, tracking)`, which emails the buyer, and `markDelivered`, in `src/features/admin/order-actions.ts`

**Checkpoint**: real content can replace sample data.

---

## Phase 6: User Story 3 - Customer accounts (P3)

**Goal**: register, see past orders, save addresses.

**Independent Test**: register with a guest order's email, verify, and find the order.

- [X] T040 [US3] Test in `tests/integration/account-access.test.ts`: only own orders and addresses; unverified email sees no guest orders; deletion keeps order records without user_id
- [X] T041 [P] [US3] Add the `reset-password` page in `src/app/(account)/` with the recovery email in `src/features/accounts/emails.ts`
- [X] T042 [US3] Add the `addresses` table (user_id, recipient, street, city, postal code, EU country) in `src/db/schema/addresses.ts` with a migration, and `saveAddress` and `deleteAddress` in `src/features/accounts/actions.ts`
- [X] T043 [US3] Build `src/app/(account)/account/page.tsx`: orders matched by user_id or verified email, addresses
- [X] T044 [US3] Implement `deleteAccount` (remove user and addresses, clear user_id on orders) with confirmation in `src/features/accounts/actions.ts`
- [ ] T045 [US3] Pre-fill email and address for signed-in buyers in `src/features/checkout/start-checkout.ts`, editable in Checkout, and set user_id on the order. To pre-fill, create or update a Stripe Customer with the buyer's email and saved shipping address and pass it as `customer`; confirm the address pre-fill in Stripe test mode

**Checkpoint**: all four stories work; guest checkout unchanged.

---

## Phase 7: Launch requirements and polish

- [X] T046 Test withdrawal and refund in `tests/integration/withdrawal.test.ts`: allowed to 14 days after delivery (open while delivery date is unknown), guest token or owner only, stock restored only when marked saleable, no double refund; a partial withdrawal refunds only those items, the last one also refunds shipping, and a quantity cannot be withdrawn twice
- [X] T047 Implement `requestWithdrawal` with a confirmation step and acknowledgment email in `src/features/orders/withdrawal.ts` and on `orders/[id]/page.tsx`
- [X] T048 Implement `markReturned(withdrawalId, saleable)` and `refundWithdrawal(withdrawalId)` per contracts/server.md (Stripe partial refund with idempotency key) in `src/features/admin/refund-actions.ts` and `src/app/admin/orders/`
- [X] T049 Implement `eraseBuyerData(email)`, including export for access requests and keeping legal records, in `src/features/admin/privacy-actions.ts`; test first in `tests/integration/privacy.test.ts`: export holds only that buyer's data, erasure keeps legally required order records and touches no other buyer
- [X] T050 [P] Add shipping (including damaged pieces), returns, privacy and terms pages in `src/app/(store)/legal/[page]/page.tsx` and `src/app/(store)/contact/page.tsx`, with owner-supplied text marked DRAFT until legally reviewed
- [X] T051 [P] Add security headers in `next.config.ts`, allowing the image domain (`img-src`) and the R2 upload endpoint (`connect-src`); document Vercel Firewall rate limits for checkout and withdrawal in `docs/deploy.md`
- [X] T052 Write `README.md` and complete `docs/deploy.md`: paid Vercel plan, `fra1`, Neon Frankfurt, R2 EU bucket with custom domain, CORS and purge token, Stripe Tax registration and webhook, Resend domain, `scripts/make-admin.ts`
- [X] T053 Audit accessibility (keyboard-only checkout, alt text, contrast, reduced motion) and performance (main content within 2.5s on mobile) and fix findings in `src/`
- [X] T054 Run a security review of auth, admin, webhook and order access, and fix critical and high findings in `src/`
- [ ] T055 Run every check and scenario in `specs/001-artisan-eshop/quickstart.md`

---

## Dependencies & Execution Order

- Setup → Foundational → stories → Launch requirements.
- **US1** and **US2** need only Foundational; T029 edits the product page from T019.
- **US4** needs Foundational; its order screens need orders from US1.
- **US3** needs US1 (orders) and T033-T034 from US4 (authentication, sign-up, verification).
- US4 is built before US3, as agreed in plan.md.
- T047 needs T023; T048 needs T039 and T047; T052 follows T051 (same file).

## Parallel Examples

- **Setup**: T003, T004, T005
- **US1**: T015 with T016; T017 alongside them
- **US2**: T027, T030, T031
- **US3**: T041 alongside T042
- **Launch**: T050 with T051

## Implementation Strategy

1. **MVP**: Phases 1-3 (T001-T026). Stop, validate in Stripe test mode, demo.
2. Add US2, the reason to buy here.
3. Add US4 and load real artisan content.
4. Add US3.
5. Complete Phase 7 before taking real payments.

Commit after each task or logical group.
