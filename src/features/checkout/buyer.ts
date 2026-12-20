import type Stripe from "stripe";
import type { Db } from "@/db/client";
import { accountAddresses, type AccountUser } from "@/features/accounts/queries";
import { logError } from "@/lib/log";
import { currentUser } from "@/lib/session";

async function stripeCustomer(
  db: Db,
  customers: Stripe["customers"],
  user: AccountUser & { name: string },
): Promise<string> {
  const [address] = await accountAddresses(db, user.id);
  const details = {
    name: user.name,
    ...(address && {
      shipping: {
        name: address.recipient,
        address: {
          line1: address.street,
          city: address.city,
          postal_code: address.postalCode,
          country: address.country,
        },
      },
    }),
  };
  // The email is verified, so an existing customer with it belongs to this person.
  const found = await customers.list({ email: user.email, limit: 1 });
  const existing = found.data[0];
  if (existing) return (await customers.update(existing.id, details)).id;
  return (await customers.create({ email: user.email, ...details })).id;
}

// Pre-filling is a convenience: if anything fails, checkout continues as a guest.
export async function checkoutBuyer(db: Db, customers: Stripe["customers"]) {
  try {
    const user = await currentUser();
    if (!user?.emailVerified) return undefined;
    try {
      return { userId: user.id, customerId: await stripeCustomer(db, customers, user) };
    } catch (error) {
      logError("Could not pre-fill checkout.", error);
      return { userId: user.id };
    }
  } catch (error) {
    logError("Could not read the session at checkout.", error);
    return undefined;
  }
}
