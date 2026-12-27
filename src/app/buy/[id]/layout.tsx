import { notFound } from "next/navigation";

import { serverGetResult } from "@/lib/server-api";
import type { SaleListing } from "@/lib/vrc";

/** Above the loading skeleton, so an unknown listing answers with a real 404 status. Same cached request as the page. */
export default async function ListingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}): Promise<JSX.Element> {
  const { id } = await params;
  if ((await serverGetResult<SaleListing>(`/api/sale-listings/${id}/`, 30)).notFound) notFound();
  return <>{children}</>;
}
