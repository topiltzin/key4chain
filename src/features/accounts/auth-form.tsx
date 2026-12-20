"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { LogoMark } from "@/components/logo";
import { authText as text } from "./messages";

type Outcome = { error?: string; done?: string };

// Submitting never resets the inputs, so typed values survive an error.
export function AuthForm({
  title,
  action,
  onSubmit,
  children,
}: {
  title: string;
  action: string;
  onSubmit: (data: Record<string, string>) => Promise<Outcome>;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true);
    setOutcome(await onSubmit(data).catch(() => ({ error: text.failed })));
    setBusy(false);
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-card border border-line bg-surface p-6 shadow-lift">
      <LogoMark className="size-10" />
      <h1 className="text-3xl font-semibold">{title}</h1>
      {outcome.done ? (
        <p role="status">{outcome.done}</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          {children}
          {outcome.error && (
            <p role="alert" className="text-danger">
              {outcome.error}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? text.working : action}
          </Button>
        </form>
      )}
    </div>
  );
}
