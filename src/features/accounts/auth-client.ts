"use client";

import { createAuthClient } from "better-auth/react";
import { authText as text } from "./messages";

// Requests go through the HTTP routes, where Better Auth's rate limits apply.
export const authClient = createAuthClient();

export function authError(error: { status: number }): string {
  if (error.status === 429) return text.tooMany;
  return error.status === 403 ? text.unverified : text.failed;
}
