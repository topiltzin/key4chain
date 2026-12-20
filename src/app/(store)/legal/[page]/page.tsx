import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@/components/card";
import { draftNotice, legalPages } from "./content";

const contentFor = (page: string) =>
  Object.hasOwn(legalPages, page) ? legalPages[page] : undefined;

export async function generateMetadata({ params }: PageProps<"/legal/[page]">): Promise<Metadata> {
  return { title: contentFor((await params).page)?.title };
}

export default async function LegalPage({ params }: PageProps<"/legal/[page]">) {
  const content = contentFor((await params).page);
  if (!content) notFound();
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-semibold">{content.title}</h1>
      <Card className="text-accent">{draftNotice}</Card>
      {content.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
