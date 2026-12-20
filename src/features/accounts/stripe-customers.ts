import type Stripe from "stripe";

export type Customers = Pick<Stripe["customers"], "list" | "del">;

export async function findStripeCustomers(customers: Customers, email: string) {
  return (await customers.list({ email: email.trim().toLowerCase(), limit: 100 })).data;
}

/** Deletes the saved profile. Stripe keeps invoices and payments as records. */
export async function deleteStripeCustomers(customers: Customers, email: string): Promise<void> {
  for (const customer of await findStripeCustomers(customers, email)) {
    await customers.del(customer.id);
  }
}
