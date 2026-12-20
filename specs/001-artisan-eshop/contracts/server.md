# Contract: Server Operations

Every input is validated. Actions return `{ ok: true, data }` or
`{ ok: false, error, fieldErrors? }` without internal details.

## startCheckout(items: { productId, quantity, unitPriceCents }[])

`unitPriceCents` is the price the shopper saw, used only to detect a change.

- First releases this shopper's earlier pending hold (`releaseOwnHold`, also run when the cart
  is re-read), found through a signed cookie.
- Re-reads price and stock; holds stock in one transaction; creates a pending order and a
  Stripe session (EUR, EU countries, flat shipping, automatic tax, invoice).
- Success: `{ url }`.
- Errors: `sold_out` (names the items), `price_changed`, `too_many`, `unavailable`.
- Abuse limits: 15 pieces per order, 3 unpaid holds per network address. A pending order with no
  payment session is released after 40 minutes.
- If the session cannot be created, the hold is released.

## POST /api/stripe/webhook

- Rejects an invalid signature with 400.
- `checkout.session.completed` with payment paid: pending to paid, save address and totals,
  send confirmation once.
- `checkout.session.expired`: pending to expired and restore stock, once.
- Other events: 200 and ignore. A processing or email failure returns 500 so Stripe retries.

## requestWithdrawal(orderId, token | session, items, reason?)

- Requires a confirmation step, records the request and emails an acknowledgment.

## Account operations

- Sign up, sign in, sign out and reset password through Better Auth. There is no plain "confirm
  email" link: sign-up emails a set-password link, which also verifies the address.
- `saveAddress`, `deleteAddress`, `deleteAccount` act only on the signed-in user.

## Admin operations (admin role checked inside each)

- `saveProduct` (stock as a +/- adjustment), `publishProduct`, `archiveProduct`
- `requestImageUpload(owner)` returns a new key and a short-lived presigned PUT URL per width
- `confirmImageUpload(owner, key, altText)` checks each object is `image/jpeg` and at most
  2 MB, otherwise deletes them; `deleteImage(id)` removes objects and purges their URLs
- `saveArtisan`, `withdrawConsent`
- `markShipped(orderId, tracking)` notifies the buyer; also allowed while a partial withdrawal
  is open
- `markDelivered(orderId)` starts the withdrawal period
- `markReturned(withdrawalId, saleable)`
- `refundWithdrawal(withdrawalId)` refunds those items through Stripe, once. The withdrawal that
  completes the order also refunds shipping (rule to be confirmed by the legal advisor). The
  order becomes `refunded` only when every item is refunded; otherwise it returns to its
  earlier status
- `exportData(email)` and `eraseBuyerData(email)` for access and deletion requests, including the
  Stripe customer profile, keeping legal records
