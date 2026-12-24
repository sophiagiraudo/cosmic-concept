import type { Metadata, Viewport } from "next";
import { Courier_Prime, Figtree, Poppins } from "next/font/google";
import "./globals.css";
import { asset } from "@/lib/asset";

/*
 * The brand uses TT Chocolates (commercial, TypeType) for UI and a typewriter mono for note labels.
 * Free, OFL lookalikes: Figtree (geometric-humanist sans) and Courier Prime (typewriter mono).
 */
const display = Figtree({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-display",
  display: "swap",
});

/* the COSMIC logotype is a heavy, round geometric sans; Poppins ExtraBold is the closest free match */
const logo = Poppins({
  subsets: ["latin"],
  weight: ["400", "800"],
  variable: "--font-logo",
  display: "swap",
});

const mono = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
  display: "swap",
});

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:4600";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "COSMIC — a sculptural form in three atmospheres · Unofficial concept",
  description:
    "An unofficial, interactive concept study of the COSMIC by Kylie Jenner fragrance bottle: its sculptural form and its three fragrances. Design & development by Sofía Giraudo / SENVAIS. Not affiliated with Kylie Cosmetics.",
  openGraph: {
    title: "COSMIC — Unofficial concept experience",
    description:
      "One sculptural form, three atmospheres. A portfolio concept by Sofía Giraudo / SENVAIS. Not affiliated with Kylie Cosmetics.",
    images: [{ url: asset("/og.jpg"), width: 1200, height: 630, alt: "The Cosmic bottle in soft studio light (product photography © Kylie Cosmetics)" }],
    type: "website",
  },
  robots: { index: false, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0c090a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${logo.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
