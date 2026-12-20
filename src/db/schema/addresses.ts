import { index, pgTable, text } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { id, timestamps } from "./columns";

export const addresses = pgTable(
  "addresses",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    recipient: text("recipient").notNull(),
    street: text("street").notNull(),
    city: text("city").notNull(),
    postalCode: text("postal_code").notNull(),
    country: text("country").notNull(),
    ...timestamps(),
  },
  (table) => [index("addresses_user_idx").on(table.userId)],
);

export type Address = typeof addresses.$inferSelect;
