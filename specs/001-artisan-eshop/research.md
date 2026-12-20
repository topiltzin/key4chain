# Research: key4chain Artisan E-Shop

Stripe limits were checked against docs.stripe.com on 2026-12-19. Other decisions rest on
general knowledge; confirm library APIs against current docs during implementation.

## Application

- **Decision**: One Next.js app (App Router), server components by default, Server Actions for
  forms.
- **Rationale**: Fast first load, native on Vercel, one codebase.
- **Alternatives**: Separate API and frontend, with Vercel serving pages only (more to run; the
  user confirmed one app, as long as Vercel stores no data or files); Shopify (user chose
  Stripe, Neon).

## Database access

- **Decision**: Drizzle with Neon's serverless driver over WebSocket pooling.
- **Rationale**: Stock holds need real transactions, which the HTTP-only driver does not offer
  interactively.
- **Alternatives**: Prisma (heavier); raw SQL (more boilerplate).

## Payment

- **Decision**: Stripe hosted Checkout, cards and card wallets only, EUR.
- **Rationale**: No card data touches the store. Immediate payment methods avoid pending
  payment states.
- **Alternatives**: Embedded elements (more UI and risk); bank debits and vouchers (delayed
  confirmation).

## Stock hold

- **Decision**: Decrement stock in one conditional update when checkout starts. Set the session
  to expire just over 30 minutes later (Stripe allows 30 minutes to 24 hours). Restore stock
  on `checkout.session.expired`. A shopper's own unpaid hold is released when they return to the
  cart or retry, by expiring the open session (Stripe allows this only while it is `open`), so
  backing out never shows them a false sold out.
- **Rationale**: Two buyers cannot both take the last piece, and no cron job is needed.
- **Alternatives**: Decrement after payment (oversells, then refunds); reservation table with
  a scheduled sweep (more parts).

## Order confirmation

- **Decision**: Only the signed webhook marks an order paid. The status change is conditional,
  so repeats do nothing. A failed email returns an error so Stripe retries.
- **Rationale**: Works when the buyer closes the browser.

## Shipping and VAT

- **Decision**: One flat shipping fee for all EU countries, shown in the cart. One
  VAT-inclusive price per product; Stripe Tax works out the VAT by destination. Stripe creates
  the invoice as the VAT receipt.
- **Rationale**: Hosted Checkout has no per-country shipping amounts, and the total must be
  known before payment.
- **Alternatives**: Country chosen in the cart with per-country rates (add if costs require).

## Accounts and access

- **Decision**: Better Auth with email and password, email verification and reset; an `admin`
  role for staff. Orders are matched to accounts only by verified email.
- **Rationale**: Users stay in our database, and guest checkout is unaffected.
- **Alternatives**: Neon Auth or Clerk (another hosted dependency).

## Guest order access

- **Decision**: Emailed link carrying an HMAC of the order id.
- **Rationale**: Nothing extra to store, and order numbers cannot be guessed into access.

## Abuse protection

- **Decision**: Better Auth rate limiting for sign-in and recovery; Vercel Firewall rate limits
  for checkout and withdrawal. Framework origin checks cover CSRF on actions.

## Privacy

- **Decision**: Only strictly necessary cookies and no analytics at launch, so no cookie banner.
  Adding analytics that needs consent means adding the banner first.

## Images

R2 facts were checked against developers.cloudflare.com on 2026-12-19.

- **Decision**: Cloudflare R2 (the owner removed the EU jurisdiction requirement on 2026-12-20),
  served from a custom domain when one is set, otherwise through the app under `/images/`. The admin's
  browser resizes each photo to 480, 960 and 1600 px wide JPEG and uploads straight to R2 with
  presigned PUT URLs. The server then checks each object's type and size before saving it.
  Pages use a custom image loader, not Vercel image optimization.
- **Rationale**: The user chose R2 and wants nothing stored on Vercel. Image bytes never pass
  through Vercel, egress is free, and re-encoding removes location and camera metadata.
- **Limits found**: R2 has no presigned POST, and its docs do not describe a signed size limit,
  hence the check after upload. `r2.dev` URLs are rate-limited and for development only. The
  custom domain must be in the same Cloudflare account.
- **Verify at setup**: that a custom domain works with an EU jurisdiction bucket (the docs do
  not say). The jurisdiction cannot be changed after the bucket is created.
- **Removal**: deleting an image also purges its URL from the Cloudflare cache.
- **Alternatives**: Vercel Blob (stores on Vercel); upload through the server (bytes pass
  through Vercel); Cloudflare image transformations (another service to set up).

## Email

- **Decision**: Resend.
- **Rationale**: Simple to call from server code.

## Testing

- **Decision**: Vitest against a Neon test branch for stock, webhook and access rules; one
  Playwright guest checkout in Stripe test mode.
- **Rationale**: Matches the constitution's lean testing principle.
