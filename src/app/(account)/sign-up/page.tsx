import type { Metadata } from "next";
import { authText as text } from "@/features/accounts/messages";
import { SignUpForm } from "./form";

export const metadata: Metadata = { title: text.signUp };

export default function SignUpPage() {
  return <SignUpForm />;
}
