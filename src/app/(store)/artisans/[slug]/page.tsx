import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/db/client";
import { Portrait } from "@/features/artisans/maker-card";
import { artisansText as text } from "@/features/artisans/messages";
import { getArtisan } from "@/features/artisans/queries";
import { ProductGrid } from "@/features/catalog/product-grid";
import { listProducts, parseFilters } from "@/features/catalog/queries";

export async function generateMetadata({
  params,
}: PageProps<"/artisans/[slug]">): Promise<Metadata> {
  const artisan = await getArtisan(db(), (await params).slug);
  return artisan ? { title: artisan.name } : {};
}

export default async function ArtisanPage({ params }: PageProps<"/artisans/[slug]">) {
  const artisan = await getArtisan(db(), (await params).slug);
  if (!artisan) notFound();
  const pieces = await listProducts(db(), parseFilters({ artisan: artisan.slug }));

  return (
    <article className="flex flex-col gap-16">
      <div className="grid items-center gap-8 md:grid-cols-[2fr_3fr] md:gap-12">
        <div className="animate-rise shadow-lift rounded-card">
          <Portrait artisan={artisan} sizes="(min-width: 768px) 40vw, 100vw" />
        </div>
        <div className="flex flex-col gap-5">
          <h1 className="text-4xl font-semibold md:text-6xl">{artisan.name}</h1>
          <p className="text-muted">
            {artisan.craft}, {artisan.town}
          </p>
          {artisan.quote && (
            <blockquote className="text-2xl font-medium text-accent md:text-3xl">
              <p>“{artisan.quote}”</p>
            </blockquote>
          )}
          {artisan.story && <p className="max-w-prose whitespace-pre-line">{artisan.story}</p>}
        </div>
      </div>
      <section className="flex flex-col gap-4">
        <h2 className="text-3xl font-semibold">{text.pieces(artisan.name)}</h2>
        {pieces.length > 0 ? <ProductGrid items={pieces} /> : <p>{text.noPieces}</p>}
      </section>
    </article>
  );
}
