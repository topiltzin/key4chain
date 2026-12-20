import { ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { states as text } from "./messages";

export default function NotFound() {
  return (
    <EmptyState title={text.notFoundTitle} message={text.notFoundMessage}>
      <ButtonLink href="/shop">{text.toShop}</ButtonLink>
    </EmptyState>
  );
}
