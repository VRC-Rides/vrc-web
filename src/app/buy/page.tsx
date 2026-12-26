import type { Metadata } from "next";

import { ResultsView } from "@/components/search/ResultsView";

export const metadata: Metadata = {
  title: "Classic cars for sale",
  description: "Vintage, classic and retro cars for sale by their owners in the US and Canada.",
};

export default async function BuyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<JSX.Element> {
  return <ResultsView mode="buy" searchParams={await searchParams} />;
}
