import Image from "next/image";
import { home as text } from "@/app/(store)/home-messages";
import Magnet from "@/components/bits/magnet";
import { ButtonLink } from "@/components/button";
import type { ProductCardData } from "@/features/catalog/queries";

// Three square tiles set like a wall of Talavera: one large, two beside it.
const spots = ["col-span-2 row-span-2", "", ""];

function Collage({ pieces }: { pieces: ProductCardData[] }) {
  return (
    <div className="grid aspect-[3/2] grid-cols-3 grid-rows-2 gap-3">
      {pieces.slice(0, 3).map((piece, index) => (
        <div
          key={piece.product.id}
          className={`animate-rise ${spots[index]}`}
          style={{ animationDelay: `${index * 90}ms` }}
        >
          <div className="relative size-full overflow-hidden rounded-card bg-line shadow-lift">
            {piece.image && (
              <Image
                src={piece.image.key}
                alt={piece.image.altText}
                fill
                loading="eager"
                fetchPriority={index === 0 ? "high" : "auto"}
                sizes={
                  index === 0 ? "(min-width: 768px) 30vw, 60vw" : "(min-width: 768px) 15vw, 30vw"
                }
                className="object-cover"
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Hero({ pieces }: { pieces: ProductCardData[] }) {
  return (
    <section className="grid items-center gap-10 md:grid-cols-[6fr_5fr]">
      <div className="flex flex-col items-start gap-6">
        <h1 className="animate-rise text-4xl font-semibold sm:text-5xl lg:text-6xl">
          {text.headline}
        </h1>
        <p className="animate-rise max-w-md text-lg text-muted [animation-delay:80ms]">
          {text.subtext}
        </p>
        <div className="animate-rise flex flex-wrap gap-3 [animation-delay:160ms]">
          <Magnet padding={60} magnetStrength={5}>
            <ButtonLink href="/shop">{text.shop}</ButtonLink>
          </Magnet>
          <ButtonLink href="/artisans" variant="secondary">
            {text.meetMakers}
          </ButtonLink>
        </div>
      </div>
      <Collage pieces={pieces} />
    </section>
  );
}
