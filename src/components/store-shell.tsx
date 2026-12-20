import { UserIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { layout as text } from "@/app/(store)/messages";
import { Logo } from "@/components/logo";
import { MainNav } from "@/components/main-nav";
import { CartLink } from "@/features/cart/cart-link";

const footerLink = "inline-flex min-h-11 items-center text-muted hover:text-foreground";

function Header() {
  return (
    <header className="z-20 border-b border-line bg-background/90 backdrop-blur md:sticky md:top-0">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 md:gap-x-6 px-4 py-2 md:min-h-16">
        <Link href="/" aria-label={text.brand} className="inline-flex min-h-11 items-center">
          <Logo name={text.brand} />
        </Link>
        <MainNav label={text.mainNav} items={text.nav} />
        <div className="order-2 ml-auto flex items-center gap-2 md:order-3">
          <Link
            href="/account"
            aria-label={text.account}
            className="inline-flex size-11 items-center justify-center rounded-full hover:bg-tint"
          >
            <UserIcon size={22} aria-hidden="true" />
          </Link>
          <CartLink label={text.cart} />
        </div>
      </div>
    </header>
  );
}

function FooterColumn({ title, items }: { title: string; items: typeof text.nav }) {
  return (
    <nav aria-label={title} className="flex flex-col">
      <p className="font-semibold">{title}</p>
      {items.map((item) => (
        <Link key={item.href} href={item.href} className={footerLink}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function Footer() {
  return (
    <footer className="mt-12 border-t border-line bg-tint">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-12 md:grid-cols-[2fr_1fr_1fr]">
        <div className="col-span-2 flex flex-col items-start gap-3 md:col-span-1">
          <Logo name={text.brand} />
          <p className="max-w-xs text-muted">{text.footerNote}</p>
        </div>
        <FooterColumn title={text.footerShop} items={text.nav} />
        <FooterColumn title={text.footerHelp} items={text.footerNav} />
      </div>
    </footer>
  );
}

export function StoreShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:p-3">
        {text.skipToContent}
      </a>
      <Header />
      <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:py-12">
        {children}
      </main>
      <Footer />
    </>
  );
}
