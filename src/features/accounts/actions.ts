"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db/client";
import { addresses } from "@/db/schema";
import { auth } from "@/lib/auth";
import { EU_COUNTRIES } from "@/lib/eu";
import { parseForm, required, type ActionState } from "@/lib/form";
import { currentUser } from "@/lib/session";
import { logError } from "@/lib/log";
import { stripe } from "@/lib/stripe";
import { deleteUserData } from "./delete-account";
import { account as text } from "./messages";
import { deleteStripeCustomers } from "./stripe-customers";

// Every operation acts only on the signed-in user; no user id is accepted from the browser.
async function signedIn() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  return user;
}

const addressSchema = z.object({
  recipient: required(120),
  street: required(200),
  city: required(100),
  postalCode: required(20),
  country: z.enum(EU_COUNTRIES),
});

export async function saveAddress(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await signedIn();
  const parsed = parseForm(addressSchema, formData);
  if (parsed.failure) return parsed.failure;
  await db()
    .insert(addresses)
    .values({ ...parsed.data, userId: user.id });
  revalidatePath("/account");
  return { ok: true, message: text.addressSaved };
}

export async function deleteAddress(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await signedIn();
  const parsed = parseForm(z.object({ id: z.uuid() }), formData);
  if (parsed.failure) return parsed.failure;
  await db()
    .delete(addresses)
    .where(and(eq(addresses.id, parsed.data.id), eq(addresses.userId, user.id)));
  revalidatePath("/account");
  return { ok: true };
}

export async function deleteAccount(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await signedIn();
  const parsed = parseForm(z.object({ confirm: z.literal("on", text.confirmFirst) }), formData);
  if (parsed.failure) return { error: text.confirmFirst };
  await auth().api.signOut({ headers: await headers() });
  try {
    await deleteStripeCustomers(stripe().customers, user.email);
  } catch (error) {
    // The account is still deleted; staff can remove the Stripe profile from the log entry.
    logError(`Could not delete the Stripe customer for user ${user.id}.`, error);
  }
  await deleteUserData(db(), user.id);
  redirect("/");
}
