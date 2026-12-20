import type { Metadata } from "next";
import { Lora, Playfair_Display } from "next/font/google";
import "./globals.css";

// Baroque headings, and a calmer calligraphic serif for everything that is read at length.
const display = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
});
const body = Lora({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-lora" });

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
