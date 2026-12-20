# key4chain

An online store for handmade keychains, earrings and Talavera by Mexican artisans. It sells
within the EU in euros, with guest checkout and optional accounts.

Next.js, Neon Postgres (Drizzle), Stripe Checkout, Better Auth, Cloudflare R2 and Resend.

## Run it locally

Needs Node.js 24.

```bash
npm install
cp .env.example .env.local   # fill in the values
```

Without a Neon account, start a local Postgres in a second terminal and use the address it
prints as `DATABASE_URL`:

```bash
npx tsx scripts/local-db.ts
```

Then:

```bash
npm run db:migrate && npm run db:seed
npm run dev
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

`npm run images:upload` copies the local images in `public/dev-images/` to your R2 bucket.

The seed adds content clearly marked SAMPLE. Without R2 settings it writes placeholder images to
`public/dev-images/` (only when `APP_URL` is localhost). Uploading photos in the admin screen needs R2.

## Checks

```bash
npm run lint && npm run typecheck && npm test && npm run build
npm run test:e2e   # needs Stripe test keys and `stripe listen`
```

`npm test` uses `TEST_DATABASE_URL` (also from `.env.local`; it writes test rows), or starts a throwaway local Postgres when it is empty.

## Where things are

| Path                       | Holds                                                                        |
| -------------------------- | ---------------------------------------------------------------------------- |
| `src/app/`                 | Pages: `(store)`, `(account)`, `admin`, `api`                                |
| `src/features/`            | Logic by feature: catalog, cart, checkout, orders, artisans, accounts, admin |
| `src/db/`                  | Schema, migrations, client, seed                                             |
| `specs/001-artisan-eshop/` | Specification, plan and tasks                                                |

Deployment: [docs/deploy.md](docs/deploy.md).
