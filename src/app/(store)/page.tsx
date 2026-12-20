import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { Reveal } from "@/components/reveal";
import { db } from "@/db/client";
import { categoryEnum } from "@/db/schema";
import { MakerSpotlight } from "@/features/artisans/maker-spotlight";
import { listArtisans } from "@/features/artisans/queries";
import { ProductGrid } from "@/features/catalog/product-grid";
import { listProducts, parseFilters, type ProductCardData } from "@/features/catalog/queries";
import { CategoryTiles } from "@/features/home/category-tiles";
import { CraftMarquee } from "@/features/home/craft-marquee";
import { Hero } from "@/features/home/hero";
import { community } from "./community/messages";
import { home as text } from "./home-messages";

// The newest piece of each category, with keychains first as the large tile.
const byCategory = (pieces: ProductCardData[]) =>
  categoryEnum.enumValues.flatMap(
    (category) => pieces.find((piece) => piece.product.category === category) ?? [],
  );

function MakerPromise() {
  return (
    <section className="grid gap-8 rounded-card bg-tint p-6 md:grid-cols-2 md:p-12">
      <div className="flex flex-col items-start gap-4">
        <h2 className="text-3xl font-semibold md:text-4xl">{text.helpTitle}</h2>
        <p className="text-muted">{text.help}</p>
        <Link
          href="/community"
          className="inline-flex min-h-11 items-center text-primary underline"
        >
          {text.helpLink}
        </Link>
      </div>
      <ul className="flex flex-col justify-center gap-4">
        {community.practices.map((practice) => (
          <li key={practice}>
            <Reveal>
              <p className="rounded-card bg-surface p-4 shadow-lift">{practice}</p>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function HomePage() {
  const [pieces, makers] = await Promise.all([
    listProducts(db(), parseFilters({})),
    listArtisans(db(), 3),
  ]);
  const tiles = byCategory(pieces);
  const crafts = [...new Set(makers.map((maker) => maker.craft))];

  return (
    <div className="flex flex-col gap-20 md:gap-28">
      <Hero pieces={tiles.length === 3 ? tiles : pieces} />
      {crafts.length > 0 && (
        <CraftMarquee
          label={text.crafts}
          pauseLabel={text.pause}
          playLabel={text.play}
          crafts={crafts}
        />
      )}
      {tiles.length > 0 && (
        <section className="flex flex-col gap-6">
          <h2 className="text-3xl font-semibold md:text-4xl">{text.categories}</h2>
          <CategoryTiles pieces={tiles} />
        </section>
      )}
      {pieces.length > 0 && (
        <section className="flex flex-col gap-6">
          <h2 className="text-3xl font-semibold md:text-4xl">{text.featured}</h2>
          <ProductGrid items={pieces.slice(0, 4)} />
        </section>
      )}
      {makers.length > 0 && (
        <section className="flex flex-col gap-6">
          <h2 className="text-3xl font-semibold md:text-4xl">{text.makers}</h2>
          <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
            {makers.map((artisan) => (
              <li key={artisan.id} className="w-[78%] shrink-0 snap-start md:w-auto">
                <MakerSpotlight artisan={artisan} />
              </li>
            ))}
          </ul>
          <ButtonLink href="/artisans" variant="secondary" className="self-start">
            {text.meetMakers}
          </ButtonLink>
        </section>
      )}
      <MakerPromise />
    </div>
  );
}
