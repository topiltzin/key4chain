# Quickstart: Validate the Store

The commands below exist once the setup tasks are done.

## Prerequisites

- Node.js 24, npm, Stripe CLI
- Neon database and test branch, Stripe test keys, Resend key
- R2 bucket (EU) with an API token, public image domain, and CORS allowing `PUT` with
  `Content-Type` from `APP_URL`; a Cloudflare token limited to cache purge

`.env.local`: `DATABASE_URL`, `TEST_DATABASE_URL`, `STRIPE_SECRET_KEY`,
`STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `BETTER_AUTH_SECRET`,
`ORDER_LINK_SECRET`, `APP_URL`, `EMAIL_FROM`, `SHIPPING_FEE_CENTS`,
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `NEXT_PUBLIC_IMAGE_BASE_URL`, `CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_API_TOKEN`

## Run

```bash
npm install
npm run db:migrate && npm run db:seed
npm run dev
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Seed data is clearly marked as sample content and must not reach production.

## Automated checks

```bash
npm run lint && npm run typecheck && npm test && npm run build
npm run test:e2e
```

## Manual scenarios

1. **Guest purchase** (phone width): buy with card `4242 4242 4242 4242`. Expect an order
   number, one email and stock reduced by one.
2. **Declined card** `4000 0000 0000 0002`: no paid order; the cart is intact.
3. **Last piece**: start checkout in two browsers. The second is told it is sold out.
4. **Repeat event**: resend the completed event. Still one order and one email.
5. **Outside the EU**: the UK and Switzerland cannot be selected.
6. **Story**: from a product, see the maker and open the profile in one tap.
7. **Account**: register with the guest email and verify; the order appears.
8. **Withdrawal**: from the emailed link, confirm; expect an acknowledgment and an admin entry.
9. **Access**: a changed order token and a non-admin visit to `/admin` show nothing.
10. **Accessibility**: keyboard-only checkout, and a Lighthouse audit on shop and product pages.

See [data-model.md](data-model.md) and [contracts/](contracts/) for the rules behind these.
