import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { id, time, timestamps } from "./columns";
import { products } from "./products";

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "paid",
  "shipped",
  "expired",
  "withdrawal_requested",
  "refunded",
]);

export type ShippingAddress = {
  name: string;
  line1: string;
  line2: string | null;
  city: string;
  postalCode: string;
  country: string;
};

export type WithdrawalItem = { orderItemId: string; quantity: number };

export const orders = pgTable(
  "orders",
  {
    id: id(),
    number: text("number").notNull().unique(),
    userId: text("user_id"),
    // Keyed hash of the buyer's network address, kept only while the order holds stock.
    clientHash: text("client_hash"),
    // Email and address are collected by Stripe, so they are empty until the order is paid.
    email: text("email"),
    shippingAddress: jsonb("shipping_address").$type<ShippingAddress>(),
    subtotalCents: integer("subtotal_cents").notNull(),
    shippingCents: integer("shipping_cents").notNull(),
    vatCents: integer("vat_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    stripeSessionId: text("stripe_session_id").unique(),
    stripePaymentId: text("stripe_payment_id"),
    invoiceUrl: text("invoice_url"),
    status: orderStatusEnum("status").notNull().default("pending"),
    trackingReference: text("tracking_reference"),
    paidAt: time("paid_at"),
    shippedAt: time("shipped_at"),
    deliveredAt: time("delivered_at"),
    confirmationSentAt: time("confirmation_sent_at"),
    ...timestamps(),
  },
  (table) => [index("orders_email_idx").on(table.email), index("orders_user_idx").on(table.userId)],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: id(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer("quantity").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    // Snapshots, so past orders survive catalog changes.
    productName: text("product_name").notNull(),
    artisanName: text("artisan_name").notNull(),
    ...timestamps(),
  },
  (table) => [
    check("order_items_quantity_positive", sql`${table.quantity} >= 1`),
    index("order_items_order_idx").on(table.orderId),
  ],
);

export const withdrawals = pgTable(
  "withdrawals",
  {
    id: id(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    items: jsonb("items").$type<WithdrawalItem[]>().notNull(),
    reason: text("reason"),
    requestedAt: time("requested_at").notNull().defaultNow(),
    acknowledgedAt: time("acknowledged_at"),
    returnedAt: time("returned_at"),
    refundedAt: time("refunded_at"),
    refundCents: integer("refund_cents"),
    stripeRefundId: text("stripe_refund_id"),
    ...timestamps(),
  },
  (table) => [index("withdrawals_order_idx").on(table.orderId)],
);

export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Withdrawal = typeof withdrawals.$inferSelect;
