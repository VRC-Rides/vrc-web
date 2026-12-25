import { Barlow_Condensed, DM_Serif_Display } from "next/font/google";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { DESIGN_PREVIEWS_ON } from "@/app/design/looks";

/*
 * Design options A, B and C for review. Local development builds only: every other build
 * (staging, production) answers 404 here. Both fonts are SIL Open Font License.
 */
const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-dmserif",
});
const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  variable: "--font-barlowc",
});

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function DesignLayout({ children }: { children: ReactNode }): JSX.Element {
  if (!DESIGN_PREVIEWS_ON) notFound();
  return <div className={`${dmSerif.variable} ${barlowCondensed.variable}`}>{children}</div>;
}
