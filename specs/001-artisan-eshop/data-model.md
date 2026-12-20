# Data Model: key4chain Artisan E-Shop

Money is stored as integer euro cents. All records have an id and created/updated times.
Better Auth owns its user, session and verification tables.

## Artisan

- `slug` (unique), `name`, `town`, `craft`, `story`, `quote`, `photo_key`, `photo_alt`
- `certified_talavera` (boolean), `certification_reference`
- `consent_given_at`, `consent_note`, `consent_withdrawn_at`
- Publishable only with consent given and not withdrawn.
- Withdrawal removes photo, story and quote, and unpublishes the artisan's products.

## Product

- `slug` (unique), `name`, `category` (keychain, earring, talavera), `description`
- `price_cents` (> 0, VAT included), `stock` (>= 0), `size`, `materials`, `care`
- `label`: certified_talavera, talavera_inspired or hand_painted_ceramic
- `glaze_safety` (lead content statement), `food_safe_proof` (optional)
- `safety_info`, `manufacturer`, `eu_responsible`
- `status`: draft, published or archived; belongs to one Artisan
- Publishing requires a publishable artisan, a photo, materials and safety information.
- `certified_talavera` requires a certified artisan.
- Earrings and ceramics require `glaze_safety`.

## ProductImage

- `product_id`, `key`, `alt_text` (required), `position`
- `key` is the R2 object base name; the three widths are stored as `<key>-<width>.jpg`. The
  public address is built from configuration, so the domain can change without a migration.

## Cart

Kept in the browser only: product ids and quantities (at most 5 of a piece, 15 per order). Prices and stock are always re-read on
the server.

## Order

- `number` (unique, readable), `user_id` (optional), `email`
- `client_hash`: keyed hash of the network address, kept only while the order is pending
- `shipping_address` (EU country only), `subtotal_cents`, `shipping_cents`, `vat_cents`,
  `total_cents`
- `stripe_session_id` (unique), `stripe_payment_id`, `invoice_url`
- `status`, `tracking_reference`, `paid_at`, `shipped_at`, `delivered_at`, `confirmation_sent_at`

```text
pending ──paid──> paid ──ship──> shipped
   └──expired──> expired (stock restored)
paid | shipped ──withdrawal──> withdrawal_requested ──refund──> refunded
```

A partial refund returns the order to `shipped` (or `paid`); `refunded` means every item.

Stock returns after a withdrawal only when staff mark the piece as received and saleable.

## OrderItem

- `order_id`, `product_id`, `quantity` (>= 1), `unit_price_cents`
- Snapshots of `product_name` and `artisan_name`, so past orders survive catalog changes.

## Withdrawal

- `order_id`, `items`, `reason` (optional), `requested_at`, `acknowledged_at`,
  `returned_at`, `refunded_at`, `refund_cents`, `stripe_refund_id`
- A quantity can be withdrawn only once.
- Accepted up to 14 days after delivery; staff record delivery problems and exceptions.

## Customer and Address

- Sign-up takes name and email. The emailed link sets the password and verifies the address.
- Customer is the auth user with `role` (customer or admin).
- Address: `user_id`, recipient, street, city, postal code, EU country.
- Deleting an account removes the user and addresses; orders keep legally required data with
  `user_id` cleared.
