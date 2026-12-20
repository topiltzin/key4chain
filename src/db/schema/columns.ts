import { timestamp, uuid } from "drizzle-orm/pg-core";

export const id = () => uuid("id").primaryKey().defaultRandom();

export const time = (name: string) => timestamp(name, { withTimezone: true });

export const timestamps = () => ({
  createdAt: time("created_at").notNull().defaultNow(),
  updatedAt: time("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
