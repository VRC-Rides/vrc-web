import { notFound } from "next/navigation";

import type { Look } from "@/components/layout/PublicLayout";

/** Design previews exist only in local development builds. */
export const DESIGN_PREVIEWS_ON = process.env.NEXT_PUBLIC_ENVIRONMENT === "development";

export const LOOKS: Look[] = ["a", "b", "c"];

export function lookOr404(value: string): Look {
  if (!(LOOKS as string[]).includes(value)) notFound();
  return value as Look;
}
