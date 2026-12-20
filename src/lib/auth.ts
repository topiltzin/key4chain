import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { setPasswordEmail } from "@/features/accounts/emails";
import { env } from "./env";
import { logError } from "./log";

function runAfterResponse(task: Promise<unknown>): void {
  try {
    after(task);
  } catch {
    // Outside a request (tests, scripts) the promise simply runs.
    task.catch((error) => logError("A background task failed.", error));
  }
}

async function sendSetPasswordLink(email: string): Promise<void> {
  await auth().api.requestPasswordReset({ body: { email, redirectTo: "/reset-password" } });
}

function createAuth() {
  return betterAuth({
    baseURL: env("app").APP_URL,
    secret: env("auth").BETTER_AUTH_SECRET,
    database: drizzleAdapter(db(), { provider: "pg", schema }),
    user: {
      additionalFields: {
        // `input: false` stops anyone from choosing their own role at sign-up.
        role: { type: "string", defaultValue: "customer", input: false },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) => setPasswordEmail(user.email, url),
      // Opening the emailed link proves the mailbox, so it also verifies the address.
      onPasswordReset: async ({ user }) => {
        await db()
          .update(schema.user)
          .set({ emailVerified: true })
          .where(eq(schema.user.id, user.id));
      },
      onExistingUserSignUp: ({ user }) => sendSetPasswordLink(user.email),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      // A plain "confirm" link would let someone register another person's email with their own
      // password. So the verification message is the set-password link instead.
      sendVerificationEmail: ({ user }) => sendSetPasswordLink(user.email),
    },
    // Emails are sent after the response, so timing does not reveal which accounts exist.
    advanced: { backgroundTasks: { handler: runAfterResponse } },
    rateLimit: { enabled: true, storage: "database" },
    plugins: [nextCookies()],
  });
}

let shared: ReturnType<typeof createAuth> | undefined;

export function auth(): ReturnType<typeof createAuth> {
  shared ??= createAuth();
  return shared;
}
