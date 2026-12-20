# Deploying key4chain

Vercel runs the app and stores no data or files. Data lives in Neon and images in Cloudflare R2.

## 1. Neon

1. Create a project in **AWS Frankfurt** (`eu-central-1`).
2. Copy the **pooled** connection string to `DATABASE_URL`.
3. Create a branch for tests and use it as `TEST_DATABASE_URL`.

## 2. Cloudflare R2

1. Create a bucket. For an EU jurisdiction bucket, also set `R2_URL` to its S3 endpoint
   (`https://<account>.eu.r2.cloudflarestorage.com`); the jurisdiction cannot be changed later.
2. Optional: connect a custom domain (in the same Cloudflare account) and set
   `NEXT_PUBLIC_IMAGE_BASE_URL` to it, without a trailing slash. `r2.dev` is for testing only.
3. Create an R2 API token for this bucket with object read and write.
4. Add this CORS rule, with your `APP_URL` as origin:

   ```json
   [
     {
       "AllowedOrigins": ["https://your-shop.example"],
       "AllowedMethods": ["PUT"],
       "AllowedHeaders": ["Content-Type"]
     }
   ]
   ```

5. Create a Cloudflare API token limited to **Cache Purge** for that zone
   (`CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_API_TOKEN`).

Until a public address is set, leave `NEXT_PUBLIC_IMAGE_BASE_URL` empty: the site then serves
images from the private bucket under `/images/`. A deleted image can stay in Vercel's cache for up
to a day.

## 3. Stripe

1. Set up **Stripe Tax** and your VAT registration. Checkout fails while automatic tax is not set up.
2. Set the public business details, support email and invoice settings.
3. Add a webhook endpoint `https://your-shop.example/api/stripe/webhook` for
   `checkout.session.completed` and `checkout.session.expired`; copy its secret to
   `STRIPE_WEBHOOK_SECRET`.
4. In test mode, check that only card payments are offered, that Apple Pay and Google Pay appear
   where expected, and that a signed-in buyer's address is pre-filled.

## 4. Resend

Verify a sending domain and set `RESEND_API_KEY` and `EMAIL_FROM`.

## 5. Vercel

1. Use a **paid plan**: the Hobby plan does not allow commercial use.
2. Set the function region to **Frankfurt (`fra1`)**.
3. Add every variable from `.env.example` except `TEST_DATABASE_URL`. Use long random values for
   `BETTER_AUTH_SECRET` and `ORDER_LINK_SECRET` (`openssl rand -base64 32`), and set
   `SHIPPING_FEE_CENTS`.
4. The image and upload addresses are written into the security headers at build time, so
   redeploy after changing them.
5. Apply migrations from your machine before deploying: `npm run db:migrate` with the production
   `DATABASE_URL`. Never run `npm run db:seed` against production.

### Firewall rate limits

The app already limits one order to 15 pieces and one network address to 3 unpaid holds. Someone
with many addresses could still hold stock, so also add rate-limit rules in Vercel Firewall.
Checkout and withdrawal are Server Actions: `POST` requests carrying a `Next-Action` header. Next.js
can forward an action posted to any page, so match the header, not only the path:

| Rule    | Condition                                                      | Suggested limit          |
| ------- | -------------------------------------------------------------- | ------------------------ |
| Actions | `POST` with a `Next-Action` header, path not starting `/admin` | 30 per 10 minutes per IP |

If stock is ever blocked this way, add a bot challenge (Vercel BotID) to checkout.

Sign-in, sign-up and password reset are limited by the app itself.

## 6. First administrator

1. Sign up on the live site and confirm your email.
2. Run `npx tsx scripts/make-admin.ts you@example.com` with the production `DATABASE_URL`.
3. Open `/admin`.

## Before taking real payments

- Replace every DRAFT text (legal pages, contact, community) and have it legally reviewed.
- Get a legal and tax review: VAT, withdrawal and shipping refunds, GDPR retention, product
  safety and lead limits.
- Add real artisans only with recorded consent.
