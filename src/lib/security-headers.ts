import { r2Endpoint } from "./r2-endpoint";

// Read at build time by next.config.ts.
export function securityHeaders(environment: Record<string, string | undefined>) {
  const images = environment.NEXT_PUBLIC_IMAGE_BASE_URL;
  const account = environment.R2_ACCOUNT_ID;
  const upload = account ? r2Endpoint(account, environment.R2_URL || undefined) : "";
  // Next.js needs inline scripts to start; development also needs eval.
  const eval_ = environment.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${eval_}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${images ? new URL(images).origin : ""}`,
    `connect-src 'self' ${upload}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  return [
    { key: "Content-Security-Policy", value: policy.map((part) => part.trim()).join("; ") },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ];
}
