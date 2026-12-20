import { revalidatePath } from "next/cache";
import { z } from "zod";
import { admin as text } from "./messages";

export function refreshPages(): void {
  revalidatePath("/", "layout");
}

export const slugSchema = z
  .string()
  .trim()
  .max(80)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, text.slugRule);
