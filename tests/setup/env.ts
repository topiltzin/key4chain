import { inject } from "vitest";

// Fake values: tests never call the real services.
Object.assign(process.env, {
  DATABASE_URL: inject("databaseUrl"),
  APP_URL: "http://localhost:3000",
  STRIPE_SECRET_KEY: "sk_test_fake",
  STRIPE_WEBHOOK_SECRET: "whsec_test_secret",
  SHIPPING_FEE_CENTS: "690",
  RESEND_API_KEY: "re_fake",
  EMAIL_FROM: "key4chain <shop@example.com>",
  BETTER_AUTH_SECRET: "test-auth-secret-0123456789-abcdefghij",
  ORDER_LINK_SECRET: "test-order-link-secret-0123456789-abcdefg",
});
