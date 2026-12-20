import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/button";
import { Reveal } from "@/components/reveal";
import { talavera as text } from "./messages";
import mosaic from "./mosaico.webp";

export const metadata: Metadata = { title: text.title, description: text.intro };

export default function TalaveraPage() {
  return (
    <article className="flex flex-col gap-16 md:gap-24">
      <header className="grid items-center gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <h1 className="text-4xl font-semibold md:text-6xl">{text.title}</h1>
          <p className="max-w-md text-lg text-muted">{text.intro}</p>
          <ButtonLink href="/shop?category=talavera" className="self-start">
            {text.toShop}
          </ButtonLink>
        </div>
        {/* Served as it is: the image loader is only for photos stored in R2. */}
        <Image
          src={mosaic}
          alt={text.mosaicAlt}
          unoptimized
          loading="eager"
          fetchPriority="high"
          className="h-auto w-full animate-rise rounded-card shadow-lift"
        />
      </header>
      <Reveal className="mx-auto flex max-w-2xl flex-col gap-3">
        <h2 className="text-3xl font-semibold">{text.recognitionTitle}</h2>
        <p className="text-lg">{text.recognition}</p>
        <a
          href={text.sourceUrl}
          className="inline-flex min-h-11 items-center text-primary underline"
        >
          {text.sourceLink}
        </a>
      </Reveal>
      <section className="flex flex-col gap-6 rounded-card bg-tint p-6 md:p-12">
        <h2 className="text-3xl font-semibold">{text.processTitle}</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {text.process.map((step) => (
            <li key={step}>
              <Reveal className="h-full">
                <p className="h-full rounded-card bg-surface p-4 shadow-lift">{step}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>
      <section className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <h2 className="text-3xl font-semibold">{text.labelsTitle}</h2>
        <dl className="flex flex-col gap-4">
          {text.labels.map((label) => (
            <div key={label.term} className="grid gap-x-6 sm:grid-cols-[13rem_1fr]">
              <dt className="font-semibold text-accent">{label.term}</dt>
              <dd>{label.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  );
}
