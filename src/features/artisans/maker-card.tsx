import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/card";
import type { Artisan } from "@/db/schema";
import { artisansText as text } from "./messages";

export function Portrait({ artisan, sizes }: { artisan: Artisan; sizes: string }) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-card bg-line">
      {artisan.photoKey && (
        <Image
          src={artisan.photoKey}
          alt={artisan.photoAlt ?? artisan.name}
          fill
          sizes={sizes}
          className="object-cover"
        />
      )}
    </div>
  );
}

export function MakerCard({ artisan }: { artisan: Artisan }) {
  return (
    <Card className="grid grid-cols-[6rem_1fr] gap-4">
      <Portrait artisan={artisan} sizes="96px" />
      <div>
        <p className="font-semibold">{artisan.name}</p>
        <p className="text-sm text-muted">
          {artisan.craft}, {artisan.town}
        </p>
        {artisan.story && <p className="line-clamp-3 text-sm">{artisan.story}</p>}
        <Link
          href={`/artisans/${artisan.slug}`}
          className="inline-flex min-h-11 items-center text-primary underline"
        >
          {text.profile(artisan.name)}
        </Link>
      </div>
    </Card>
  );
}
