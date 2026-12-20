import { boolean, pgTable, text } from "drizzle-orm/pg-core";
import { id, time, timestamps } from "./columns";

export const artisans = pgTable("artisans", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  town: text("town").notNull(),
  craft: text("craft").notNull(),
  // Story, quote and photo are removed when consent is withdrawn.
  story: text("story"),
  quote: text("quote"),
  photoKey: text("photo_key"),
  photoAlt: text("photo_alt"),
  certifiedTalavera: boolean("certified_talavera").notNull().default(false),
  certificationReference: text("certification_reference"),
  consentGivenAt: time("consent_given_at"),
  consentNote: text("consent_note"),
  consentWithdrawnAt: time("consent_withdrawn_at"),
  ...timestamps(),
});

export type Artisan = typeof artisans.$inferSelect;
