import { notFound } from "next/navigation";

import { serverGetResult } from "@/lib/server-api";
import type { Vehicle } from "@/lib/vrc";

/**
 * Sits above the loading skeleton, so an unknown car answers with a real 404 status. It uses the
 * same cached request as the page, so a real car costs no extra trip to the API.
 */
export default async function VehicleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}): Promise<JSX.Element> {
  const { id } = await params;
  if ((await serverGetResult<Vehicle>(`/api/vehicles/${id}/`, 60)).notFound) notFound();
  return <>{children}</>;
}
