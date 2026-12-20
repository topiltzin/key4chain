import { z } from "zod";

const text = z.string().min(1);
// An empty line in an .env file means "not set".
const optionalUrl = z.preprocess((value) => value || undefined, z.url().optional());
const secret = z.string().min(32, "must be at least 32 characters");

// Grouped so that each feature only requires the variables it uses.
const groups = {
  database: z.object({ DATABASE_URL: z.url() }),
  app: z.object({ APP_URL: z.url() }),
  stripe: z.object({ STRIPE_SECRET_KEY: text }),
  stripeWebhook: z.object({ STRIPE_WEBHOOK_SECRET: text }),
  shipping: z.object({ SHIPPING_FEE_CENTS: z.coerce.number().int().min(0) }),
  email: z.object({ RESEND_API_KEY: text, EMAIL_FROM: text }),
  auth: z.object({ BETTER_AUTH_SECRET: secret }),
  orderLink: z.object({ ORDER_LINK_SECRET: secret }),
  r2: z.object({
    R2_ACCOUNT_ID: text,
    R2_ACCESS_KEY_ID: text,
    R2_SECRET_ACCESS_KEY: text,
    R2_BUCKET: text,
    // The bucket's S3 endpoint; needed only for a bucket with a jurisdiction, such as EU.
    R2_URL: optionalUrl,
    NEXT_PUBLIC_IMAGE_BASE_URL: optionalUrl,
  }),
  cachePurge: z.object({ CLOUDFLARE_ZONE_ID: text, CLOUDFLARE_API_TOKEN: text }),
};

type Groups = typeof groups;

export function env<K extends keyof Groups>(group: K): z.infer<Groups[K]> {
  const result = groups[group].safeParse(process.env);
  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Missing or invalid environment variables: ${names}`);
  }
  return result.data as z.infer<Groups[K]>;
}
