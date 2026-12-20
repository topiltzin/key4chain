import { z } from "zod";
import { formText as text } from "./form-messages";

export type ActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  // What was typed, so a form with an error keeps it.
  values?: Record<string, string>;
};

export function parseForm<T extends z.ZodType>(schema: T, formData: FormData) {
  const values = Object.fromEntries(
    [...formData].filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data as z.output<T>, values };
  const fieldErrors = Object.fromEntries(
    result.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
  );
  return { failure: { error: text.checkFields, fieldErrors, values } satisfies ActionState };
}

export const required = (max: number) => z.string().trim().min(1, text.required).max(max);
export const optional = (max: number) => z.string().trim().max(max).default("");
