import localFont from "next/font/local";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { TestBanner } from "@/components/layout/TestBanner";
import { IS_PRODUCTION } from "@/lib/env";
import { AppProviders } from "@/providers/AppProviders";

import "./globals.css";

// Two self-hosted families (both SIL Open Font License, see PHOTO_CREDITS.md): Archivo for text,
// Besley for headings. Variable fonts, Latin subset.
const archivo = localFont({
  src: "./fonts/archivo-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-sans",
});
const besley = localFont({
  src: "./fonts/besley-latin-wght-normal.woff2",
  weight: "400 900",
  display: "swap",
  variable: "--font-serif",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://vrcrides.com"),
  title: {
    default: "VRC Rides - Vintage-Retro-Classic",
    template: "%s | VRC Rides",
  },
  description:
    "Rent, buy and sell vintage, classic and retro cars from verified owners in the US and Canada.",
  keywords: ["vintage cars", "classic car rental", "retro rides", "car rental", "vintage rental"],
  openGraph: {
    title: "VRC Rides - Vintage-Retro-Classic",
    description: "Rent, buy and sell collector cars from verified owners in the US and Canada.",
    type: "website",
    images: [{ url: "/images/photos/share-home.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/images/photos/share-home.jpg"] },
  robots: IS_PRODUCTION
    ? { index: true, follow: true }
    : { index: false, follow: false, nocache: true }, // emits noindex,nofollow
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>): JSX.Element {
  return (
    <html lang="en" suppressHydrationWarning className={`${archivo.variable} ${besley.variable}`}>
      <body className="font-sans antialiased">
        <AppProviders>
          <TestBanner />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
