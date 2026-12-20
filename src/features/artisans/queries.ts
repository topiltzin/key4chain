import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";
import type { Db } from "@/db/client";
import { artisans } from "@/db/schema";

// Only artisans whose consent stands may appear anywhere on the store.
const publishable = and(isNotNull(artisans.consentGivenAt), isNull(artisans.consentWithdrawnAt));

export function listArtisans(db: Db, limit = 100) {
  return db.select().from(artisans).where(publishable).orderBy(asc(artisans.name)).limit(limit);
}

export async function getArtisan(db: Db, slug: string) {
  const [artisan] = await db
    .select()
    .from(artisans)
    .where(and(publishable, eq(artisans.slug, slug)));
  return artisan ?? null;
}
