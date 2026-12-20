import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { categoryLabels } from "@/features/catalog/messages";
import type { ProductCardData } from "@/features/catalog/queries";

// One large tile and two smaller ones: three categories, three cells.
export function CategoryTiles({ pieces }: { pieces: ProductCardData[] }) {
  return (
    <ul className="grid auto-rows-[11rem] grid-cols-2 gap-4 md:auto-rows-[26rem] md:grid-cols-[4fr_3fr_3fr]">
      {pieces.map((piece, index) => (
        <li
          key={piece.product.category}
          className={index === 0 ? "col-span-2 row-span-2 md:col-span-1 md:row-span-1" : ""}
        >
          <Reveal className="h-full">
            <Link
              href={`/shop?category=${piece.product.category}`}
              className="group relative block h-full overflow-hidden rounded-card bg-line"
            >
              {piece.image && (
                <Image
                  src={piece.image.key}
                  alt=""
                  fill
                  sizes={
                    index === 0 ? "(min-width: 768px) 38vw, 70vw" : "(min-width: 768px) 30vw, 35vw"
                  }
                  className="object-cover transition-transform duration-500 ease-out-strong group-hover:scale-105"
                />
              )}
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 font-medium shadow-lift">
                {categoryLabels[piece.product.category]}
                <ArrowRightIcon
                  aria-hidden="true"
                  className="transition-transform duration-200 ease-out-strong group-hover:translate-x-1"
                />
              </span>
            </Link>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
