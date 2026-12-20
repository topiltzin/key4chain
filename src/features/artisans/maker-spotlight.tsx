import Link from "next/link";
import SpotlightCard from "@/components/bits/spotlight-card";
import type { Artisan } from "@/db/schema";
import { Portrait } from "./maker-card";

export function MakerSpotlight({ artisan }: { artisan: Artisan }) {
  return (
    <SpotlightCard
      theme="light"
      spotlightColor="var(--primary)"
      style={{ "--spotlight-card-surface": "var(--surface)" } as React.CSSProperties}
      className="h-full !rounded-card !p-4"
    >
      <Link href={`/artisans/${artisan.slug}`} className="flex h-full flex-col gap-3">
        <Portrait artisan={artisan} sizes="(min-width: 768px) 33vw, 80vw" />
        <span className="font-display text-xl font-semibold">{artisan.name}</span>
        <span className="text-sm text-muted">
          {artisan.craft}, {artisan.town}
        </span>
        {artisan.quote && (
          <span className="font-display text-lg italic text-accent">“{artisan.quote}”</span>
        )}
      </Link>
    </SpotlightCard>
  );
}
