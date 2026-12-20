import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: { default: "key4chain", template: "%s | key4chain" },
  description: "Handmade keychains, earrings and Talavera by Mexican artisans.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={outfit.variable}>
      <body className="flex min-h-[100dvh] flex-col antialiased">{children}</body>
    </html>
  );
}
