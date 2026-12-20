import type { Metadata } from "next";
import { EB_Garamond, Elsie_Swash_Caps } from "next/font/google";
import "./globals.css";

// Curled baroque capitals for headings, and an old-style book face for everything read at length.
const display = Elsie_Swash_Caps({
  subsets: ["latin"],
  weight: ["400", "900"],
  variable: "--font-elsie",
});
const body = EB_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-garamond",
});

export const metadata: Metadata = {
  title: { default: "key4chain", template: "%s | key4chain" },
  description: "Handmade keychains, earrings and Talavera by Mexican artisans.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="flex min-h-[100dvh] flex-col antialiased">{children}</body>
    </html>
  );
}
