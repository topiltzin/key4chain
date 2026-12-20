import { and, eq } from "drizzle-orm";
import type Stripe from "stripe";
import type { Db } from "@/db/client";
import { orders, type ShippingAddress } from "@/db/schema";
import { sendOrderConfirmation } from "@/features/orders/emails";
import { logError } from "@/lib/log";
import { cancelPendingOrder } from "./stock";

type Session = Stripe.Checkout.Session;
type Dependencies = { db: Db; stripe: Pick<Stripe, "invoices"> };

async function findOrder(db: Db, session: Session) {
  const [bySession] = await db.select().from(orders).where(eq(orders.stripeSessionId, session.id));
  const orderId = session.metadata?.orderId;
  if (bySession || !orderId) return bySession;
  const [byId] = await db.select().from(orders).where(eq(orders.id, orderId));
  return byId;
}

function idOf(value: string | { id: string } | null): string | null {
  return typeof value === "string" ? value : (value?.id ?? null);
}

function shippingAddress(session: Session): ShippingAddress | null {
  const details = session.collected_information?.shipping_details;
  if (!details) return null;
  const { line1, line2, city, postal_code, country } = details.address;
  return {
    name: details.name,
    line1: line1 ?? "",
    line2,
    city: city ?? "",
    postalCode: postal_code ?? "",
    country: country ?? "",
  };
}

async function markPaid({ db, stripe }: Dependencies, orderId: string, session: Session) {
  const invoiceId = idOf(session.invoice);
  const invoice = invoiceId ? await stripe.invoices.retrieve(invoiceId) : null;
  await db
    .update(orders)
    .set({
      status: "paid",
      clientHash: null,
      paidAt: new Date(),
      stripeSessionId: session.id,
      stripePaymentId: idOf(session.payment_intent),
      invoiceUrl: invoice?.hosted_invoice_url ?? null,
      email: session.customer_details?.email?.toLowerCase() ?? null,
      shippingAddress: shippingAddress(session),
      subtotalCents: session.amount_subtotal ?? undefined,
      shippingCents: session.total_details?.amount_shipping ?? undefined,
      vatCents: session.total_details?.amount_tax ?? undefined,
      totalCents: session.amount_total ?? undefined,
    })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending")));
}

async function completed(dependencies: Dependencies, session: Session) {
  if (session.payment_status !== "paid") return;
  const order = await findOrder(dependencies.db, session);
  if (!order) {
    logError(`Paid session ${session.id} has no order.`);
    return;
  }
  if (order.status === "expired") {
    // Failing keeps the event visible in Stripe until someone refunds or restores the order.
    throw new Error(`Order ${order.number} was paid after it expired.`);
  }
  if (order.status === "pending") await markPaid(dependencies, order.id, session);
  // Also runs on a retry, in case the first attempt failed to send.
  await sendOrderConfirmation(dependencies.db, order.id);
}

export async function handleStripeEvent(
  dependencies: Dependencies,
  event: Stripe.Event,
): Promise<void> {
  if (event.type === "checkout.session.completed") {
    await completed(dependencies, event.data.object);
  } else if (event.type === "checkout.session.expired") {
    const order = await findOrder(dependencies.db, event.data.object);
    if (order) await cancelPendingOrder(dependencies.db, order.id);
  }
}
