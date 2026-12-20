import { StoreShell } from "@/components/store-shell";

// Rendered on every request, so stock and catalog changes show immediately and nothing is cached.
export const dynamic = "force-dynamic";

export default function AccountLayout({ children }: LayoutProps<"/">) {
  return <StoreShell>{children}</StoreShell>;
}
