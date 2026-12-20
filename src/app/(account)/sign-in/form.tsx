"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Field } from "@/components/field";
import { authClient, authError } from "@/features/accounts/auth-client";
import { AuthForm } from "@/features/accounts/auth-form";
import { authText as text } from "@/features/accounts/messages";

const link = "inline-flex min-h-11 items-center text-primary underline";

export function SignInForm() {
  const router = useRouter();

  async function signIn({ email, password }: Record<string, string>) {
    const { error } = await authClient.signIn.email({ email, password, callbackURL: "/account" });
    if (error) return { error: authError(error) };
    router.push("/account");
    router.refresh();
    return {};
  }

  return (
    <div className="flex flex-col gap-4">
      <AuthForm title={text.signIn} action={text.signIn} onSubmit={signIn}>
        <Field label={text.email} name="email" type="email" autoComplete="email" required />
        <Field
          label={text.password}
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </AuthForm>
      <div className="mx-auto flex w-full max-w-sm flex-col">
        <Link href="/reset-password" className={link}>
          {text.forgot}
        </Link>
        <Link href="/sign-up" className={link}>
          {text.noAccount}
        </Link>
        <p className="text-muted">{text.guest}</p>
      </div>
    </div>
  );
}
