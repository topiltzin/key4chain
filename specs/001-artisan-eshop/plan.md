# Implementation Plan: key4chain Artisan E-Shop

**Branch**: `001-artisan-eshop` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-artisan-eshop/spec.md`

## Summary

A mobile-first store for artisan keychains, earrings and Talavera pieces, sold inside the EU in
euros. One Next.js app serves the store, the artisan stories, optional accounts and the admin
screen. Stripe hosted Checkout takes payment and Neon Postgres holds the data. Decisions and
reasons are in [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript (strict) on Node.js 24 LTS

**Primary Dependencies**: Next.js App Router (latest stable at setup), Tailwind CSS, Drizzle
ORM, Better Auth, Stripe SDK, Resend, AWS SDK S3 client and presigner (for R2), Zod

**Storage**: Neon Postgres (EU, Frankfurt); Cloudflare R2 (EU) for images; nothing on Vercel

**Testing**: Vitest for logic and database integration; Playwright for guest checkout

**Target Platform**: Vercel (Node.js functions, `fra1`); current mobile and desktop browsers

**Project Type**: Web application, single project

**Performance Goals**: Main page content visible within 2.5 s on a typical mobile connection

**Constraints**: WCAG 2.2 AA; EU shipping only; EUR only; no card data stored; GDPR

**Scale/Scope**: Under 200 products, one to a few staff, low concurrent traffic

## Constitution Check

*GATE: passed before research and again after design.*

| Principle | How the design meets it |
|-----------|-------------------------|
| I. Readable, focused code | Strict TypeScript, ESLint and Prettier gate every change |
| II. Errors and boundaries | Zod validates forms, actions and environment; webhook signature verified |
| III. Lean testing | Tests only for money, stock, webhooks and access, plus one browser test |
| IV. Simplicity | One app, hosted checkout, no queue, cron, CMS or client state library |
| V. Maintainable structure | Code grouped by feature under `src/features/` |

No violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-artisan-eshop/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── pages.md
│   └── server.md
└── tasks.md          # created by /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── app/              # routes: (store), (account), admin, api
├── features/
│   ├── catalog/
│   ├── cart/
│   ├── checkout/     # stock hold, Stripe session, webhook handling
│   ├── orders/       # order view, withdrawal, emails
│   ├── artisans/
│   ├── accounts/
│   └── admin/
├── components/       # shared UI
├── db/               # schema, client, migrations, seed
└── lib/              # env, auth, money
tests/
├── unit/
├── integration/
└── e2e/
```

**Structure Decision**: A single project. The store and admin screen share one data model and
deployment, so separate frontend and backend projects would add cost without benefit.

## Delivery Order

1. Project setup, data model and seed data.
2. Catalog, cart and guest checkout (User Story 1).
3. Artisan, Talavera and community pages (User Story 2).
4. Admin screen (User Story 4), moved ahead of accounts so real content can be entered.
5. Accounts (User Story 3).
6. Launch checks: privacy, withdrawal, safety information, accessibility and performance.

## Design Direction

Photo-led and mobile-first: cobalt blue, warm white and a terracotta accent, with the maker's
face and story on every product page. Build the UI with the `design-taste-frontend` skill and
check it with `ui-ux-pro-max`.

## Needed Before Launch

- Vercel (a paid plan, as the Hobby plan is for non-commercial use), Neon, Stripe and Resend
  accounts, and a sending domain.
- A Cloudflare account with R2, and a domain added to it to serve the images.
- Real artisan stories, photos and recorded consent.
- Legal and tax review: VAT registration, withdrawal, GDPR, product safety and lead limits.

## Complexity Tracking

No entries.
