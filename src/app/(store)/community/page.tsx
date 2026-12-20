import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/card";
import { Reveal } from "@/components/reveal";
import { community as text } from "./messages";

export const metadata: Metadata = { title: text.title };

export default function CommunityPage() {
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold md:text-6xl">{text.title}</h1>
        <p className="text-lg text-muted">{text.intro}</p>
      </header>
      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold">{text.practicesTitle}</h2>
        <ul className="flex flex-col gap-3">
          {text.practices.map((practice) => (
            <li key={practice}>
              <Reveal>
                <p className="rounded-card bg-tint p-4">{practice}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>
      <Card>
        <h2 className="text-xl font-semibold text-accent">{text.draftTitle}</h2>
        <p>{text.draft}</p>
      </Card>
      <ButtonLink href="/artisans">{text.toArtisans}</ButtonLink>
    </article>
  );
}
