"use client";

import Link from "next/link";
import { Field } from "@/components/field";
import { authClient, authError } from "@/features/accounts/auth-client";
import { AuthForm } from "@/features/accounts/auth-form";
import { authText as text } from "@/features/accounts/messages";

async function signUp({ name, email }: Record<string, string>) {
  // A throwaway password: the real one is chosen through the emailed link.
  const password = crypto.randomUUID() + crypto.randomUUID();
  const { error } = await authClient.signUp.email({ name, email, password });
  return error ? { error: authError(error) } : { done: text.checkEmail };
}

export function SignUpForm() {
  return (
    <div className="flex flex-col gap-4">
      <AuthForm title={text.signUp} action={text.signUp} onSubmit={signUp}>
        <Field label={text.name} name="name" autoComplete="name" required maxLength={80} />
        <Field label={text.email} name="email" type="email" autoComplete="email" required />
      </AuthForm>
      <div className="mx-auto w-full max-w-sm">
        <Link href="/sign-in" className="inline-flex min-h-11 items-center text-primary underline">
          {text.haveAccount}
        </Link>
      </div>
    </div>
  );
}
