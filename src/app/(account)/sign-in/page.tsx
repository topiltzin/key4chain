import type { Metadata } from "next";
import { authText as text } from "@/features/accounts/messages";
import { SignInForm } from "./form";

export const metadata: Metadata = { title: text.signIn };

export default function SignInPage() {
  return <SignInForm />;
}
