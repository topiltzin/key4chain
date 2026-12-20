import Image from "next/image";
import emblem from "./brand/emblem.png";
import wordmarkDark from "./brand/wordmark-dark.png";
import wordmark from "./brand/wordmark.png";

// `unoptimized` serves the file as it is; the image loader is only for photos stored in R2.

/** The tile emblem on its own, for small square spots. */
export function LogoMark({ className = "" }: { className?: string }) {
  return <Image src={emblem} alt="" unoptimized className={className} />;
}

export function Logo({ name }: { name: string }) {
  const letters = "h-7 w-auto md:h-9";
  return (
    <span className="inline-flex items-center gap-2">
      <Image src={emblem} alt="" unoptimized loading="eager" className="size-10 md:size-12" />
      {/* Navy lettering on light, warm white on dark; only one of the two is ever displayed. */}
      <Image
        src={wordmark}
        alt={name}
        unoptimized
        loading="eager"
        className={`${letters} dark:hidden`}
      />
      <Image src={wordmarkDark} alt={name} unoptimized className={`${letters} hidden dark:block`} />
    </span>
  );
}
