"use client";

import { useActionState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Field, Select, TextArea } from "@/components/field";
import type { ActionState } from "@/lib/form";

export type FieldSpec = {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "textarea" | "select" | "checkbox" | "hidden";
  value?: string;
  hint?: string;
  step?: string;
  options?: { value: string; label: string }[];
};

function AdminField({ spec, state }: { spec: FieldSpec; state: ActionState }) {
  const { name, label, type = "text", hint, step, options } = spec;
  const value = state.values?.[name] ?? spec.value ?? "";
  const error = state.fieldErrors?.[name];
  const shared = { name, label, hint, error };

  if (type === "hidden") return <input type="hidden" name={name} value={spec.value} />;
  if (type === "textarea") return <TextArea {...shared} defaultValue={value} />;
  if (type === "select") {
    return (
      <Select key={value} {...shared} defaultValue={value}>
        {options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    );
  }
  if (type === "checkbox") {
    return (
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name={name} defaultChecked={value === "on"} className="size-5" />
        {label}
      </label>
    );
  }
  return <Field {...shared} type={type} step={step} defaultValue={value} />;
}

export function ActionForm({
  action,
  fields,
  submit,
  variant,
  children,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  fields: FieldSpec[];
  submit: string;
  variant?: "primary" | "secondary" | "danger";
  children?: ReactNode;
}) {
  const [state, formAction, busy] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-3">
      {fields.map((spec) => (
        <AdminField key={spec.name} spec={spec} state={state} />
      ))}
      {children}
      <p aria-live="polite" className={state.ok ? "text-primary" : "text-danger"}>
        {state.ok ? state.message : state.error}
      </p>
      <Button type="submit" variant={variant} disabled={busy} className="self-start">
        {submit}
      </Button>
    </form>
  );
}
