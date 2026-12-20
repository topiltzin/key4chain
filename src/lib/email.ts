import { Resend } from "resend";
import { env } from "./env";

export type Email = { to: string; subject: string; text: string };

// The idempotency key stops a retried request from sending the same message twice.
export async function sendEmail(email: Email, idempotencyKey?: string): Promise<void> {
  const { RESEND_API_KEY, EMAIL_FROM } = env("email");
  const { error } = await new Resend(RESEND_API_KEY).emails.send(
    { from: EMAIL_FROM, ...email },
    { idempotencyKey },
  );
  if (error) {
    throw new Error(`Email could not be sent: ${error.name}`);
  }
}
