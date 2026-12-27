import type { Metadata } from "next";

import { ResultsView } from "@/components/search/ResultsView";

export const metadata: Metadata = {
  title: "Rent a classic car",
  description: "Rent vintage, classic and retro cars from their owners in the US and Canada.",
};

export default async function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<JSX.Element> {
  return <ResultsView mode="rent" searchParams={await searchParams} />;
}
