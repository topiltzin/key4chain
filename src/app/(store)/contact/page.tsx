import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/card";
import { contact as text } from "./messages";

export const metadata: Metadata = { title: text.title };

export default function ContactPage() {
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-3xl font-semibold">{text.title}</h1>
      <Card className="text-accent">{text.draft}</Card>
      <p>{text.help}</p>
      <ButtonLink href="/shop" variant="secondary" className="self-start">
        {text.toShop}
      </ButtonLink>
    </article>
  );
}
