import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/features/admin/guard";
import { admin as text } from "@/features/admin/messages";

export const metadata: Metadata = { title: text.title, robots: { index: false } };
export const dynamic = "force-dynamic";

const link = "inline-flex min-h-11 items-center px-2 hover:text-primary";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <nav aria-label={text.title} className="mb-6 flex flex-wrap gap-2 border-b border-line">
        <Link href="/admin/products" className={link}>
          {text.products}
        </Link>
        <Link href="/admin/artisans" className={link}>
          {text.artisans}
        </Link>
        <Link href="/admin/orders" className={link}>
          {text.orders}
        </Link>
        <Link href="/admin/privacy" className={link}>
          {text.privacy}
        </Link>
      </nav>
      <main>{children}</main>
    </div>
  );
}
