"use client";

import { Field } from "@/components/field";
import { authClient, authError } from "@/features/accounts/auth-client";
import { AuthForm } from "@/features/accounts/auth-form";
import { authText as text } from "@/features/accounts/messages";

async function requestLink({ email }: Record<string, string>) {
  const { error } = await authClient.requestPasswordReset({
    email,
    redirectTo: "/reset-password",
  });
  return error ? { error: authError(error) } : { done: text.linkSent };
}

export function ResetPasswordForm({ token }: { token?: string }) {
  if (!token) {
    return (
      <AuthForm title={text.resetTitle} action={text.sendLink} onSubmit={requestLink}>
        <Field label={text.email} name="email" type="email" autoComplete="email" required />
      </AuthForm>
    );
  }

  async function save({ password }: Record<string, string>) {
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    return error ? { error: text.invalidLink } : { done: text.passwordSaved };
  }

  return (
    <AuthForm title={text.resetTitle} action={text.saveNewPassword} onSubmit={save}>
      <Field
        label={text.newPassword}
        hint={text.passwordHint}
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={10}
        required
      />
    </AuthForm>
  );
}
