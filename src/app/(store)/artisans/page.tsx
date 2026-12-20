import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { db } from "@/db/client";
import { MakerSpotlight } from "@/features/artisans/maker-spotlight";
import { artisansText as text } from "@/features/artisans/messages";
import { listArtisans } from "@/features/artisans/queries";

export const metadata: Metadata = { title: text.title };

export default async function ArtisansPage() {
  const makers = await listArtisans(db());
  if (makers.length === 0) {
    return (
      <EmptyState title={text.emptyTitle} message={text.emptyMessage}>
        <ButtonLink href="/shop">{text.toShop}</ButtonLink>
      </EmptyState>
    );
  }
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl font-semibold md:text-5xl">{text.title}</h1>
        <p className="text-lg text-muted">{text.intro}</p>
      </header>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {makers.map((artisan, index) => (
          <li
            key={artisan.id}
            className="animate-rise"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <MakerSpotlight artisan={artisan} />
          </li>
        ))}
      </ul>
    </div>
  );
}
