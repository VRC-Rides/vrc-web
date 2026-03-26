import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppProviders } from "@/providers/AppProviders";

import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://vrcrides.com"),
  title: {
    default: "VRC Rides - Vintage-Retro-Classic",
    template: "%s | VRC Rides",
  },
  description:
    "Book unique vintage, retro and classic rides from verified hosts. Search by city, choose your dates, and drive.",
  keywords: ["vintage cars", "classic car rental", "retro rides", "car rental", "vintage rental"],
  openGraph: {
    title: "VRC Rides - Vintage-Retro-Classic",
    description: "Book unique vintage rides from verified hosts. Search by city, book, and drive.",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>): JSX.Element {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${fraunces.variable}`}
    >
      <body className="font-sans antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
