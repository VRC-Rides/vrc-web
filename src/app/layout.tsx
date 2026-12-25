import { Archivo, Plus_Jakarta_Sans } from "next/font/google";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { TestBanner } from "@/components/layout/TestBanner";
import { IS_PRODUCTION } from "@/lib/env";
import { AppProviders } from "@/providers/AppProviders";

import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

// Headings (look A): sturdy, slightly wide grotesque with an automotive feel. SIL OFL.
const archivo = Archivo({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-archivo",
  axes: ["wdth"],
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
  },
  robots: IS_PRODUCTION
    ? { index: true, follow: true }
    : { index: false, follow: false, nocache: true }, // emits noindex,nofollow
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>): JSX.Element {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${archivo.variable}`}
    >
      <body className="font-sans antialiased">
        <AppProviders>
          <TestBanner />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
