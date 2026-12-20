"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function MainNav({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string }[];
}) {
  const path = usePathname();
  return (
    <nav
      aria-label={label}
      className="order-3 -mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 md:order-2 md:mx-0 md:w-auto md:px-0"
    >
      {items.map((item) => {
        const current = path === item.href || path.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 font-medium text-muted transition-colors duration-150 hover:text-foreground aria-[current=page]:bg-tint aria-[current=page]:text-primary"
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
