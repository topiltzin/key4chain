import type { Metadata } from "next";
import { SlidersHorizontalIcon } from "@phosphor-icons/react/ssr";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Field, Select } from "@/components/field";
import { db } from "@/db/client";
import { artisans, products } from "@/db/schema";
import { categoryLabels, shop as text } from "@/features/catalog/messages";
import { ProductGrid } from "@/features/catalog/product-grid";
import {
  listProducts,
  onSale,
  parseFilters,
  type CatalogFilters,
} from "@/features/catalog/queries";

export const metadata: Metadata = { title: text.title };

async function sellingArtisans() {
  return db()
    .selectDistinct({ slug: artisans.slug, name: artisans.name })
    .from(artisans)
    .innerJoin(products, eq(products.artisanId, artisans.id))
    .where(onSale)
    .orderBy(artisans.name);
}

const chip =
  "inline-flex min-h-11 shrink-0 items-center rounded-full border border-line bg-surface px-4 font-medium " +
  "transition-[transform,background-color] duration-150 ease-out-strong active:scale-[0.97] " +
  "aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-on-primary";

// Links, so each category has its own address and works without JavaScript.
function CategoryChips({ filters }: { filters: CatalogFilters }) {
  const choices = [["", text.all], ...Object.entries(categoryLabels)];
  const href = (category: string) => {
    const query = new URLSearchParams({
      ...(category && { category }),
      ...(filters.artisan && { artisan: filters.artisan }),
      ...(filters.q && { q: filters.q }),
      ...(filters.sort !== "newest" && { sort: filters.sort }),
    }).toString();
    return query ? `/shop?${query}` : "/shop";
  };
  return (
    <nav aria-label={text.category} className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1">
      {choices.map(([value, label]) => (
        <Link
          key={label}
          href={href(value)}
          aria-current={(filters.category ?? "") === value ? "page" : undefined}
          className={chip}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

async function Filters({ filters }: { filters: CatalogFilters }) {
  const makers = await sellingArtisans();
  const active = Boolean(filters.q || filters.artisan || filters.sort !== "newest");
  return (
    <details open={active} className="rounded-card border border-line bg-surface px-4">
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-medium">
        <SlidersHorizontalIcon size={20} aria-hidden="true" />
        {text.refine}
      </summary>
      <form action="/shop" className="grid gap-3 pb-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
        {filters.category && <input type="hidden" name="category" value={filters.category} />}
        <Field label={text.search} name="q" type="search" defaultValue={filters.q} />
        <Select label={text.artisan} name="artisan" defaultValue={filters.artisan ?? ""}>
          <option value="">{text.all}</option>
          {makers.map((maker) => (
            <option key={maker.slug} value={maker.slug}>
              {maker.name}
            </option>
          ))}
        </Select>
        <Select label={text.sort} name="sort" defaultValue={filters.sort}>
          {Object.entries(text.sorts).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Button type="submit">{text.apply}</Button>
      </form>
    </details>
  );
}

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const filters = parseFilters(await searchParams);
  const items = await listProducts(db(), filters);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-4xl font-semibold md:text-5xl">{text.title}</h1>
      <CategoryChips filters={filters} />
      {/* The key resets the inputs when the filters in the address change. */}
      <Filters key={JSON.stringify(filters)} filters={filters} />
      {items.length > 0 ? (
        <ProductGrid items={items} aboveFold />
      ) : (
        <EmptyState title={text.emptyTitle} message={text.emptyMessage}>
          <ButtonLink href="/shop">{text.clear}</ButtonLink>
        </EmptyState>
      )}
    </div>
  );
}
