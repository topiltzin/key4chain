import { sendEmail } from "@/lib/email";
import { accountEmails as text } from "./messages";

export function setPasswordEmail(to: string, url: string): Promise<void> {
  return sendEmail({ to, subject: text.passwordSubject, text: `${text.passwordBody}\n\n${url}` });
}
