import { ArrowCounterClockwiseIcon, LockKeyIcon, TruckIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db/client";
import type { Product, ProductImage } from "@/db/schema";
import { MakerCard } from "@/features/artisans/maker-card";
import { AddToCart } from "@/features/cart/add-to-cart";
import { productLabels, product as text, shop } from "@/features/catalog/messages";
import { getProduct } from "@/features/catalog/queries";
import { formatEuros } from "@/lib/money";

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const found = await getProduct(db(), (await params).slug);
  return found
    ? { title: found.product.name, description: found.product.description.slice(0, 160) }
    : {};
}

function Photos({ images }: { images: ProductImage[] }) {
  return (
    <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto md:grid md:grid-cols-2">
      {images.map((image, index) => (
        <div
          key={image.id}
          className="animate-rise relative aspect-square w-full shrink-0 snap-start overflow-hidden rounded-card bg-line shadow-lift only:w-full first:md:col-span-2 md:w-auto [&:not(:only-child)]:w-[85%] md:[&:not(:only-child)]:w-auto"
        >
          <Image
            src={image.key}
            alt={image.altText}
            fill
            loading={index === 0 ? "eager" : "lazy"}
            fetchPriority={index === 0 ? "high" : "auto"}
            sizes="(min-width: 768px) 50vw, 85vw"
            className="object-cover"
          />
        </div>
      ))}
    </div>
  );
}

type Row = [string, string | null];

function Group({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <details open className="border-b border-line">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between font-semibold">
        {title}
      </summary>
      <dl className="flex flex-col gap-3 pb-4">
        {rows
          .filter(([, value]) => value)
          .map(([term, value]) => (
            <div key={term} className="grid gap-x-4 sm:grid-cols-[9rem_1fr]">
              <dt className="text-sm text-muted">{term}</dt>
              <dd className="whitespace-pre-line">{value}</dd>
            </div>
          ))}
      </dl>
    </details>
  );
}

function Details({ product }: { product: Product }) {
  const foodSafety =
    product.category === "talavera" ? (product.foodSafeProof ?? text.notForFood) : null;
  return (
    <section aria-label={text.details}>
      <Group
        title={text.about}
        rows={[
          [text.label, productLabels[product.label]],
          [text.size, product.size],
          [text.materials, product.materials],
          [text.care, product.care],
        ]}
      />
      <Group
        title={text.safetyGroup}
        rows={[
          [text.glaze, product.glazeSafety],
          [text.foodSafety, foodSafety],
          [text.safety, product.safetyInfo],
        ]}
      />
      <Group
        title={text.businessGroup}
        rows={[
          [text.manufacturer, product.manufacturer],
          [text.euResponsible, product.euResponsible],
        ]}
      />
    </section>
  );
}

const assuranceIcons = [TruckIcon, ArrowCounterClockwiseIcon, LockKeyIcon];

function Assurances() {
  return (
    <ul className="flex flex-col gap-2 rounded-card bg-tint p-4 text-sm">
      {text.assurances.map((line, index) => {
        const Icon = assuranceIcons[index];
        return (
          <li key={line} className="flex items-center gap-3">
            <Icon size={20} className="shrink-0 text-primary" aria-hidden="true" />
            {line}
          </li>
        );
      })}
    </ul>
  );
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const found = await getProduct(db(), (await params).slug);
  if (!found) notFound();
  const { product, artisan, images } = found;

  return (
    <article className="grid items-start gap-8 md:grid-cols-[6fr_5fr] md:gap-12">
      <div className="min-w-0 md:sticky md:top-24">
        <Photos images={images} />
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-semibold md:text-5xl">{product.name}</h1>
          <p className="text-muted">
            {text.madeBy}{" "}
            <Link
              href={`/artisans/${artisan.slug}`}
              className="inline-flex min-h-11 items-center text-primary underline"
            >
              {artisan.name}
            </Link>
            , {artisan.town}
          </p>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-4">
          <p className="text-3xl font-semibold">{formatEuros(product.priceCents)}</p>
          {product.stock > 0 && <p className="text-accent">{shop.left(product.stock)}</p>}
          <p className="w-full text-sm text-muted">{text.vatIncluded}</p>
        </div>
        <AddToCart productId={product.id} priceCents={product.priceCents} stock={product.stock} />
        <Assurances />
        <p>{product.description}</p>
        <p className="text-sm text-muted">{text.vary}</p>
        <MakerCard artisan={artisan} />
        <Details product={product} />
      </div>
    </article>
  );
}
