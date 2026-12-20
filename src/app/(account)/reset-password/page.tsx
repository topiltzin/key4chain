import type { Metadata } from "next";
import { authText as text } from "@/features/accounts/messages";
import { ResetPasswordForm } from "./form";

export const metadata: Metadata = {
  title: text.resetTitle,
  robots: { index: false },
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === "string" ? token : undefined} />;
}
