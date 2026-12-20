import Image from "next/image";
import Link from "next/link";
import { formatEuros } from "@/lib/money";
import { shop as text } from "./messages";
import type { ProductCardData } from "./queries";

function availability(stock: number) {
  if (stock === 0) return text.soldOut;
  return stock <= 3 ? text.left(stock) : null;
}

function ProductCard({ product, artisanName, image, eager }: ProductCardData & { eager: boolean }) {
  const note = availability(product.stock);
  return (
    <li>
      <Link
        href={`/products/${product.slug}`}
        className="group flex flex-col gap-1 transition-transform duration-150 ease-out-strong active:scale-[0.98]"
      >
        <div className="relative mb-2 aspect-square overflow-hidden rounded-card bg-line transition-shadow duration-300 group-hover:shadow-lift">
          {image && (
            <Image
              src={image.key}
              alt={image.altText}
              fill
              loading={eager ? "eager" : "lazy"}
              fetchPriority={eager ? "high" : "auto"}
              sizes="(min-width: 768px) 25vw, 50vw"
              className="object-cover transition-transform duration-500 ease-out-strong group-hover:scale-105"
            />
          )}
        </div>
        <span className="font-medium group-hover:text-primary">{product.name}</span>
        <span className="text-sm text-muted">{text.by(artisanName)}</span>
        <span className="flex flex-wrap justify-between gap-x-2">
          <span className="font-semibold">{formatEuros(product.priceCents)}</span>
          {note && <span className="text-sm text-accent">{note}</span>}
        </span>
      </Link>
    </li>
  );
}

// `aboveFold` loads the first row at once, because it is what the shopper sees first.
export function ProductGrid({
  items,
  aboveFold = false,
}: {
  items: ProductCardData[];
  aboveFold?: boolean;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
      {items.map((item, index) => (
        <ProductCard key={item.product.id} {...item} eager={aboveFold && index < 2} />
      ))}
    </ul>
  );
}
